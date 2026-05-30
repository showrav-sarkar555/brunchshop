const Defect = require('../models/Defect');
const Inventory = require('../models/Inventory');
const mongoose = require('mongoose');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES, DEFECT_STATUS } = require('../config/constants');

/**
 * @desc    Get all defect reports
 * @route   GET /api/defects
 * @access  Private
 */
const getDefects = asyncHandler(async (req, res) => {
    const { 
        status, 
        branchId,
        productId,
        startDate,
        endDate,
        page = 1, 
        limit = 20 
    } = req.query;

    // Build query with branch isolation
    let query = { ...req.branchFilter };

    if (req.user.role === ROLES.ADMIN && branchId) {
        query.branch = branchId;
    }

    if (status) query.status = status;
    if (productId) query.product = productId;

    if (startDate || endDate) {
        query.createdAt = {};
        if (startDate) query.createdAt.$gte = new Date(startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            query.createdAt.$lte = end;
        }
    }

    const defects = await Defect.find(query)
        .populate('branch', 'name code')
        .populate('product', 'name sku image costPrice')
        .populate('reportedBy', 'name email')
        .populate('reviewedBy', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Defect.countDocuments(query);

    res.status(200).json({
        success: true,
        count: defects.length,
        total,
        pages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        data: defects
    });
});

/**
 * @desc    Get single defect report
 * @route   GET /api/defects/:id
 * @access  Private
 */
const getDefect = asyncHandler(async (req, res) => {
    const defect = await Defect.findById(req.params.id)
        .populate('branch', 'name code address')
        .populate('product', 'name sku price image costPrice')
        .populate('reportedBy', 'name email phone')
        .populate('reviewedBy', 'name email');

    if (!defect) {
        return res.status(404).json({
            success: false,
            message: 'Defect report not found'
        });
    }

    // Check branch access for employees
    if (req.user.role === ROLES.EMPLOYEE) {
        const userBranchId = (req.user.branch._id || req.user.branch).toString();
        if (defect.branch._id.toString() !== userBranchId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
    }

    res.status(200).json({
        success: true,
        data: defect
    });
});

/**
 * @desc    Create defect report (Employee)
 * @route   POST /api/defects
 * @access  Private (Employee)
 */
const createDefect = asyncHandler(async (req, res) => {
    const { productId, quantity, reason, description, images } = req.body;

    // Get branch ID
    const branchId = req.branchId || req.user.branch._id || req.user.branch;

    // Check if product exists in branch inventory
    const inventory = await Inventory.findOne({
        branch: branchId,
        product: productId
    }).populate('product', 'name sku costPrice');

    if (!inventory) {
        return res.status(404).json({
            success: false,
            message: 'Product not found in your branch inventory'
        });
    }

    if (inventory.quantity < quantity) {
        return res.status(400).json({
            success: false,
            message: `Cannot report ${quantity} defective items. Only ${inventory.quantity} in stock.`
        });
    }

    // Calculate loss value
    const lossValue = quantity * (inventory.product.costPrice || 0);

    const defect = await Defect.create({
        branch: branchId,
        product: productId,
        quantity,
        reason,
        description,
        images,
        reportedBy: req.user._id,
        lossValue
    });

    await defect.populate([
        { path: 'branch', select: 'name code' },
        { path: 'product', select: 'name sku costPrice' }
    ]);

    res.status(201).json({
        success: true,
        message: 'Defect report submitted successfully',
        data: defect
    });
});

/**
 * @desc    Approve defect report (Admin)
 * @route   PUT /api/defects/:id/approve
 * @access  Admin
 */
const approveDefect = asyncHandler(async (req, res) => {
    const { reviewNotes } = req.body;

    const defect = await Defect.findById(req.params.id);

    if (!defect) {
        return res.status(404).json({
            success: false,
            message: 'Defect report not found'
        });
    }

    if (defect.status !== DEFECT_STATUS.PENDING) {
        return res.status(400).json({
            success: false,
            message: `Defect report already ${defect.status}`
        });
    }

    try {
        // Update inventory - deduct defective quantity
        await Inventory.updateStock(defect.branch, defect.product, -defect.quantity);

        // Update defect status
        defect.status = DEFECT_STATUS.APPROVED;
        defect.reviewedBy = req.user._id;
        defect.reviewedAt = new Date();
        defect.reviewNotes = reviewNotes;
        defect.inventoryAdjusted = true;
        await defect.save();

        await defect.populate([
            { path: 'product', select: 'name sku costPrice' },
            { path: 'reviewedBy', select: 'name' }
        ]);

        res.status(200).json({
            success: true,
            message: 'Defect report approved. Inventory adjusted.',
            data: defect
        });
    } catch (error) {
        throw error;
    }
});

/**
 * @desc    Reject defect report (Admin)
 * @route   PUT /api/defects/:id/reject
 * @access  Admin
 */
const rejectDefect = asyncHandler(async (req, res) => {
    const { reviewNotes } = req.body;

    const defect = await Defect.findById(req.params.id);

    if (!defect) {
        return res.status(404).json({
            success: false,
            message: 'Defect report not found'
        });
    }

    if (defect.status !== DEFECT_STATUS.PENDING) {
        return res.status(400).json({
            success: false,
            message: `Defect report already ${defect.status}`
        });
    }

    defect.status = DEFECT_STATUS.REJECTED;
    defect.reviewedBy = req.user._id;
    defect.reviewedAt = new Date();
    defect.reviewNotes = reviewNotes || 'Rejected by admin';
    await defect.save();

    await defect.populate('reviewedBy', 'name');

    res.status(200).json({
        success: true,
        message: 'Defect report rejected',
        data: defect
    });
});

/**
 * @desc    Get pending defects count
 * @route   GET /api/defects/pending-count
 * @access  Admin
 */
const getPendingCount = asyncHandler(async (req, res) => {
    const query = { status: DEFECT_STATUS.PENDING };

    if (req.query.branchId) {
        query.branch = req.query.branchId;
    }

    const count = await Defect.countDocuments(query);

    res.status(200).json({
        success: true,
        data: { pending: count }
    });
});

/**
 * @desc    Get my defect reports (Employee)
 * @route   GET /api/defects/my-reports
 * @access  Private (Employee)
 */
const getMyReports = asyncHandler(async (req, res) => {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { reportedBy: req.user._id };
    if (status) query.status = status;

    const defects = await Defect.find(query)
        .populate('product', 'name sku image')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Defect.countDocuments(query);

    res.status(200).json({
        success: true,
        count: defects.length,
        total,
        pages: Math.ceil(total / limit),
        data: defects
    });
});

module.exports = {
    getDefects,
    getDefect,
    createDefect,
    approveDefect,
    rejectDefect,
    getPendingCount,
    getMyReports
};
