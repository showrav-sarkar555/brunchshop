const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
const Branch = require('../models/Branch');
const ActivityLog = require('../models/ActivityLog');
const mongoose = require('mongoose');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES } = require('../config/constants');

/**
 * @desc    Get inventory for a branch
 * @route   GET /api/inventory
 * @access  Private
 */
const getInventory = asyncHandler(async (req, res) => {
    const { 
        branchId,
        lowStock,
        search,
        category,
        page = 1, 
        limit = 20 
    } = req.query;

    // Build query with branch isolation
    let query = { ...req.branchFilter };

    if (req.user.role === ROLES.ADMIN && branchId) {
        // $match in aggregate does NOT auto-cast strings to ObjectId — do it manually
        try {
            query.branch = new mongoose.Types.ObjectId(branchId);
        } catch (e) {
            return res.status(400).json({ success: false, message: 'Invalid branchId' });
        }
    }
    // Also ensure employee branchFilter.branch is an ObjectId (it usually is, but be safe)
    if (query.branch && typeof query.branch === 'string') {
        try { query.branch = new mongoose.Types.ObjectId(query.branch); } catch (e) {}
    }

    // Build the aggregation pipeline
    const pipeline = [
        { $match: query },
        {
            $lookup: {
                from: 'products',
                localField: 'product',
                foreignField: '_id',
                as: 'productInfo'
            }
        },
        { $unwind: '$productInfo' },
        {
            $lookup: {
                from: 'branches',
                localField: 'branch',
                foreignField: '_id',
                as: 'branchInfo'
            }
        },
        { $unwind: '$branchInfo' }
    ];

    // Add search filter
    if (search) {
        pipeline.push({
            $match: {
                $or: [
                    { 'productInfo.name': new RegExp(search, 'i') },
                    { 'productInfo.sku': new RegExp(search, 'i') }
                ]
            }
        });
    }

    // Add category filter
    if (category) {
        pipeline.push({
            $match: { 'productInfo.category': new RegExp(category, 'i') }
        });
    }

    // Add low stock filter
    if (lowStock === 'true') {
        pipeline.push({
            $match: {
                $expr: {
                    $lte: ['$quantity', { $ifNull: ['$reorderLevel', '$productInfo.reorderLevel'] }]
                }
            }
        });
    }

    // Add projection
    pipeline.push({
        $project: {
            _id: 1,
            branch: '$branchInfo',
            product: '$productInfo',
            quantity: 1,
            reservedQuantity: 1,
            availableQuantity: { $subtract: ['$quantity', { $ifNull: ['$reservedQuantity', 0] }] },
            reorderLevel: { $ifNull: ['$reorderLevel', '$productInfo.reorderLevel'] },
            isLowStock: {
                $lte: ['$quantity', { $ifNull: ['$reorderLevel', '$productInfo.reorderLevel'] }]
            },
            lastRestocked: 1,
            lastSold: 1,
            location: 1,
            updatedAt: 1
        }
    });

    // Add sorting and pagination
    pipeline.push({ $sort: { 'productInfo.name': 1 } });

    // Get total count
    const countPipeline = [...pipeline, { $count: 'total' }];
    const countResult = await Inventory.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    // Add pagination
    pipeline.push({ $skip: (parseInt(page) - 1) * parseInt(limit) });
    pipeline.push({ $limit: parseInt(limit) });

    const inventory = await Inventory.aggregate(pipeline);

    res.status(200).json({
        success: true,
        count: inventory.length,
        total,
        pages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        data: inventory
    });
});

/**
 * @desc    Get single inventory record
 * @route   GET /api/inventory/:id
 * @access  Private
 */
const getInventoryItem = asyncHandler(async (req, res) => {
    const item = await Inventory.findById(req.params.id)
        .populate('product')
        .populate('branch', 'name code');

    if (!item) {
        return res.status(404).json({
            success: false,
            message: 'Inventory record not found'
        });
    }

    // Check branch access for employees
    if (req.user.role === ROLES.EMPLOYEE) {
        const userBranchId = (req.user.branch._id || req.user.branch).toString();
        if (item.branch._id.toString() !== userBranchId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
    }

    res.status(200).json({
        success: true,
        data: item
    });
});

/**
 * @desc    Add/Update inventory for a branch
 * @route   POST /api/inventory
 * @access  Admin
 */
const setInventory = asyncHandler(async (req, res) => {
    const { branchId, productId, quantity, reorderLevel, location } = req.body;

    // Validate branch and product exist
    const [branch, product] = await Promise.all([
        Branch.findById(branchId),
        Product.findById(productId)
    ]);

    if (!branch) {
        return res.status(404).json({
            success: false,
            message: 'Branch not found'
        });
    }

    if (!product) {
        return res.status(404).json({
            success: false,
            message: 'Product not found'
        });
    }

    // Find or create inventory record
    let inventory = await Inventory.findOne({ branch: branchId, product: productId });

    if (inventory) {
        inventory.quantity = quantity;
        if (reorderLevel !== undefined) inventory.reorderLevel = reorderLevel;
        if (location) inventory.location = location;
        inventory.lastRestocked = new Date();
        await inventory.save();
    } else {
        inventory = await Inventory.create({
            branch: branchId,
            product: productId,
            quantity,
            reorderLevel: reorderLevel || product.reorderLevel,
            location
        });
    }

    await inventory.populate(['product', 'branch']);

    res.status(200).json({
        success: true,
        message: 'Inventory updated successfully',
        data: inventory
    });
});

/**
 * @desc    Adjust inventory (add/subtract)
 * @route   PUT /api/inventory/adjust
 * @access  Admin
 */
const adjustInventory = asyncHandler(async (req, res) => {
    // Handle both /:id/adjust and /adjust routes
    if (req.params.id) {
        // Handle /:id/adjust route (from admin inventory page)
        const { quantity, reason, notes } = req.body;
        
        const inventory = await Inventory.findById(req.params.id);
        
        if (!inventory) {
            return res.status(404).json({
                success: false,
                message: 'Inventory record not found'
            });
        }
        
        const oldQuantity = inventory.quantity;
        inventory.quantity = quantity;
        
        await inventory.save();
        
        // Log the adjustment in activity log
        await ActivityLog.create({
            branch: inventory.branch,
            user: req.user._id,
            action: 'INVENTORY_ADJUST',
            entity: 'Inventory',
            entityId: inventory._id,
            details: {
                product: inventory.product,
                oldQuantity,
                newQuantity: quantity,
                adjustment: quantity - oldQuantity,
                reason,
                notes
            }
        });
        
        await inventory.populate(['product', 'branch']);
        
        return res.status(200).json({
            success: true,
            message: 'Stock adjusted successfully',
            data: inventory
        });
    }
    
    // Handle /adjust route (bulk adjustment)
    const { branchId, productId, adjustment, reason } = req.body;

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const inventory = await Inventory.updateStock(branchId, productId, adjustment, session);

        await session.commitTransaction();

        await inventory.populate(['product', 'branch']);

        res.status(200).json({
            success: true,
            message: `Inventory adjusted by ${adjustment > 0 ? '+' : ''}${adjustment}`,
            data: inventory
        });
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
});

/**
 * @desc    Bulk set inventory for multiple products
 * @route   POST /api/inventory/bulk
 * @access  Admin
 */
const bulkSetInventory = asyncHandler(async (req, res) => {
    const { branchId, items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'Items array is required'
        });
    }

    const results = {
        success: [],
        failed: []
    };

    for (const item of items) {
        try {
            let inventory = await Inventory.findOne({
                branch: branchId,
                product: item.productId
            });

            if (inventory) {
                inventory.quantity = item.quantity;
                if (item.reorderLevel !== undefined) {
                    inventory.reorderLevel = item.reorderLevel;
                }
                await inventory.save();
            } else {
                inventory = await Inventory.create({
                    branch: branchId,
                    product: item.productId,
                    quantity: item.quantity,
                    reorderLevel: item.reorderLevel
                });
            }

            results.success.push(item.productId);
        } catch (error) {
            results.failed.push({
                productId: item.productId,
                error: error.message
            });
        }
    }

    res.status(200).json({
        success: true,
        message: `Processed ${items.length} items`,
        data: results
    });
});

/**
 * @desc    Get low stock alerts
 * @route   GET /api/inventory/low-stock
 * @access  Private
 */
const getLowStock = asyncHandler(async (req, res) => {
    const query = { ...req.branchFilter };

    if (req.user.role === ROLES.ADMIN && req.query.branchId) {
        query.branch = req.query.branchId;
    }

    const lowStockItems = await Inventory.aggregate([
        { $match: query },
        {
            $lookup: {
                from: 'products',
                localField: 'product',
                foreignField: '_id',
                as: 'product'
            }
        },
        { $unwind: '$product' },
        {
            $match: {
                $expr: {
                    $lte: ['$quantity', { $ifNull: ['$reorderLevel', '$product.reorderLevel'] }]
                }
            }
        },
        {
            $lookup: {
                from: 'branches',
                localField: 'branch',
                foreignField: '_id',
                as: 'branch'
            }
        },
        { $unwind: '$branch' },
        { $sort: { quantity: 1 } }
    ]);

    res.status(200).json({
        success: true,
        count: lowStockItems.length,
        data: lowStockItems
    });
});

module.exports = {
    getInventory,
    getInventoryItem,
    setInventory,
    adjustInventory,
    bulkSetInventory,
    getLowStock
};
