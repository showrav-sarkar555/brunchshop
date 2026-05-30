const Return = require('../models/Return');
const Sale = require('../models/Sale');
const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES } = require('../config/constants');

// Return policy: 3 days from purchase
const RETURN_POLICY_DAYS = 3;

/**
 * @desc    Check if a sale is eligible for return/exchange
 * @route   GET /api/returns/check-eligibility/:saleId
 * @access  Private
 */
const checkEligibility = asyncHandler(async (req, res) => {
    const sale = await Sale.findById(req.params.saleId)
        .populate('items.product', 'name sku price')
        .populate('branch', 'name');

    if (!sale) {
        return res.status(404).json({
            success: false,
            message: 'Sale not found'
        });
    }

    // Check branch access for employees
    if (req.user.role === ROLES.EMPLOYEE && sale.branch._id.toString() !== req.branchId.toString()) {
        return res.status(403).json({
            success: false,
            message: 'Access denied. This sale belongs to another branch.'
        });
    }

    const saleDate = new Date(sale.createdAt);
    const eligibleUntil = new Date(saleDate);
    eligibleUntil.setDate(eligibleUntil.getDate() + RETURN_POLICY_DAYS);

    const now = new Date();
    const isEligible = now <= eligibleUntil;
    const timeRemaining = eligibleUntil - now;

    // Calculate days, hours, minutes remaining
    const daysRemaining = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
    const hoursRemaining = Math.floor((timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutesRemaining = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
    const secondsRemaining = Math.floor((timeRemaining % (1000 * 60)) / 1000);

    // Check if there's already a return for this sale
    const existingReturn = await Return.findOne({ 
        originalSale: sale._id,
        status: { $ne: 'rejected' }
    });

    res.status(200).json({
        success: true,
        data: {
            sale: {
                _id: sale._id,
                invoiceNumber: sale.invoiceNumber,
                items: sale.items,
                total: sale.total,
                paymentMethod: sale.paymentMethod,
                customer: sale.customer,
                createdAt: sale.createdAt,
                branch: sale.branch
            },
            eligibility: {
                isEligible: isEligible && !existingReturn,
                eligibleUntil: eligibleUntil,
                timeRemaining: {
                    total: Math.max(0, timeRemaining),
                    days: Math.max(0, daysRemaining),
                    hours: Math.max(0, hoursRemaining),
                    minutes: Math.max(0, minutesRemaining),
                    seconds: Math.max(0, secondsRemaining)
                },
                reason: !isEligible ? 'Return period expired (3 days)' : 
                        existingReturn ? 'Return already processed for this sale' : null,
                existingReturn: existingReturn ? {
                    _id: existingReturn._id,
                    returnNumber: existingReturn.returnNumber,
                    status: existingReturn.status,
                    type: existingReturn.type
                } : null
            }
        }
    });
});

/**
 * @desc    Search sale by invoice number
 * @route   GET /api/returns/search-sale
 * @access  Private
 */
const searchSale = asyncHandler(async (req, res) => {
    const { invoiceNumber } = req.query;

    if (!invoiceNumber) {
        return res.status(400).json({
            success: false,
            message: 'Invoice number is required'
        });
    }

    const query = { invoiceNumber: { $regex: invoiceNumber, $options: 'i' } };

    // Restrict to branch for employees
    if (req.user.role === ROLES.EMPLOYEE) {
        query.branch = req.branchId;
    }

    const sales = await Sale.find(query)
        .populate('items.product', 'name sku price image')
        .populate('branch', 'name')
        .sort({ createdAt: -1 })
        .limit(10);

    // Add eligibility info to each sale
    const salesWithEligibility = await Promise.all(sales.map(async (sale) => {
        const saleDate = new Date(sale.createdAt);
        const eligibleUntil = new Date(saleDate);
        eligibleUntil.setDate(eligibleUntil.getDate() + RETURN_POLICY_DAYS);
        
        const now = new Date();
        const isEligible = now <= eligibleUntil;
        const timeRemaining = eligibleUntil - now;

        const existingReturn = await Return.findOne({ 
            originalSale: sale._id,
            status: { $ne: 'rejected' }
        });

        return {
            ...sale.toObject(),
            eligibility: {
                isEligible: isEligible && !existingReturn,
                eligibleUntil,
                timeRemaining: Math.max(0, timeRemaining),
                hasExistingReturn: !!existingReturn
            }
        };
    }));

    res.status(200).json({
        success: true,
        count: salesWithEligibility.length,
        data: salesWithEligibility
    });
});

/**
 * @desc    Create return/exchange request
 * @route   POST /api/returns
 * @access  Private
 */
const createReturn = asyncHandler(async (req, res) => {
    const { saleId, type, items, refundMethod, exchangeProducts, notes } = req.body;

    // Validate sale
    const sale = await Sale.findById(saleId)
        .populate('items.product', 'name sku price')
        .populate('branch', 'name');

    if (!sale) {
        return res.status(404).json({
            success: false,
            message: 'Sale not found'
        });
    }

    // Check branch access
    if (req.user.role === ROLES.EMPLOYEE && sale.branch._id.toString() !== req.branchId.toString()) {
        return res.status(403).json({
            success: false,
            message: 'Access denied'
        });
    }

    // Check eligibility
    const saleDate = new Date(sale.createdAt);
    const eligibleUntil = new Date(saleDate);
    eligibleUntil.setDate(eligibleUntil.getDate() + RETURN_POLICY_DAYS);

    if (new Date() > eligibleUntil) {
        return res.status(400).json({
            success: false,
            message: 'Return period has expired. Returns must be made within 3 days of purchase.'
        });
    }

    // Check for existing return
    const existingReturn = await Return.findOne({ 
        originalSale: sale._id,
        status: { $ne: 'rejected' }
    });

    if (existingReturn) {
        return res.status(400).json({
            success: false,
            message: 'A return has already been processed for this sale'
        });
    }

    // Validate items
    if (!items || items.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'At least one item must be selected for return'
        });
    }

    // Validate each item exists in the original sale
    for (const item of items) {
        const saleItem = sale.items.find(si => 
            si.product._id.toString() === item.product.toString()
        );
        if (!saleItem) {
            return res.status(400).json({
                success: false,
                message: `Product ${item.product} was not in the original sale`
            });
        }
        if (item.quantity > saleItem.quantity) {
            return res.status(400).json({
                success: false,
                message: `Cannot return more items than purchased`
            });
        }
    }

    // Calculate refund amount
    let refundAmount = 0;
    const returnItems = items.map(item => {
        const saleItem = sale.items.find(si => 
            si.product._id.toString() === item.product.toString()
        );
        const itemTotal = saleItem.unitPrice * item.quantity;
        refundAmount += itemTotal;
        return {
            product: item.product,
            quantity: item.quantity,
            unitPrice: saleItem.unitPrice,
            reason: item.reason,
            condition: item.condition
        };
    });

    // Generate return number
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const todayStart = new Date(date.setHours(0, 0, 0, 0));
    const todayEnd = new Date(date.setHours(23, 59, 59, 999));
    const count = await Return.countDocuments({
        createdAt: { $gte: todayStart, $lt: todayEnd }
    });
    const returnNumber = `RET-${dateStr}-${String(count + 1).padStart(5, '0')}`;

    // Create return record
    const returnData = {
        returnNumber,
        originalSale: sale._id,
        branch: sale.branch._id,
        customer: sale.customer,
        items: returnItems,
        type,
        refundAmount,
        refundMethod: refundMethod || 'original_method',
        exchangeProducts: exchangeProducts || [],
        notes,
        processedBy: req.user._id,
        eligibleUntil,
        status: 'pending'
    };

    // Calculate exchange difference if applicable
    if (type === 'exchange' && exchangeProducts && exchangeProducts.length > 0) {
        let exchangeTotal = 0;
        for (const ep of exchangeProducts) {
            const product = await Product.findById(ep.product);
            if (product) {
                exchangeTotal += product.price * ep.quantity;
            }
        }
        returnData.exchangeDifference = exchangeTotal - refundAmount;
    }

    const newReturn = await Return.create(returnData);

    res.status(201).json({
        success: true,
        message: 'Return request created successfully',
        data: newReturn
    });
});

/**
 * @desc    Process/complete return
 * @route   PUT /api/returns/:id/process
 * @access  Private
 */
const processReturn = asyncHandler(async (req, res) => {
    const { action, notes } = req.body; // action: 'approve', 'reject', 'complete'

    const returnDoc = await Return.findById(req.params.id)
        .populate('items.product', 'name sku')
        .populate('originalSale', 'invoiceNumber');

    if (!returnDoc) {
        return res.status(404).json({
            success: false,
            message: 'Return not found'
        });
    }

    // Check branch access
    if (req.user.role === ROLES.EMPLOYEE && returnDoc.branch.toString() !== req.branchId.toString()) {
        return res.status(403).json({
            success: false,
            message: 'Access denied'
        });
    }

    if (action === 'approve') {
        returnDoc.status = 'approved';
    } else if (action === 'reject') {
        returnDoc.status = 'rejected';
        returnDoc.notes = notes || returnDoc.notes;
    } else if (action === 'complete') {
        // Update inventory - add returned items back
        for (const item of returnDoc.items) {
            await Inventory.findOneAndUpdate(
                { branch: returnDoc.branch, product: item.product._id || item.product },
                { $inc: { quantity: item.quantity } }
            );
        }

        // If exchange, reduce inventory for exchanged products
        if (returnDoc.type === 'exchange' && returnDoc.exchangeProducts.length > 0) {
            for (const ep of returnDoc.exchangeProducts) {
                await Inventory.findOneAndUpdate(
                    { branch: returnDoc.branch, product: ep.product },
                    { $inc: { quantity: -ep.quantity } }
                );
            }
        }

        returnDoc.status = 'completed';
        returnDoc.completedAt = new Date();
    }

    returnDoc.processedBy = req.user._id;
    await returnDoc.save();

    res.status(200).json({
        success: true,
        message: `Return ${action}d successfully`,
        data: returnDoc
    });
});

/**
 * @desc    Get all returns
 * @route   GET /api/returns
 * @access  Private
 */
const getReturns = asyncHandler(async (req, res) => {
    const { status, type, page = 1, limit = 20 } = req.query;

    const query = {};

    if (status) query.status = status;
    if (type) query.type = type;

    // Restrict to branch for employees
    if (req.user.role === ROLES.EMPLOYEE) {
        query.branch = req.branchId;
    }

    const returns = await Return.find(query)
        .populate('originalSale', 'invoiceNumber total')
        .populate('items.product', 'name sku')
        .populate('branch', 'name')
        .populate('processedBy', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Return.countDocuments(query);

    res.status(200).json({
        success: true,
        count: returns.length,
        total,
        pages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        data: returns
    });
});

/**
 * @desc    Get single return
 * @route   GET /api/returns/:id
 * @access  Private
 */
const getReturn = asyncHandler(async (req, res) => {
    const returnDoc = await Return.findById(req.params.id)
        .populate('originalSale', 'invoiceNumber total createdAt paymentMethod')
        .populate('items.product', 'name sku price image')
        .populate('exchangeProducts.product', 'name sku price')
        .populate('branch', 'name')
        .populate('processedBy', 'name');

    if (!returnDoc) {
        return res.status(404).json({
            success: false,
            message: 'Return not found'
        });
    }

    // Check branch access
    if (req.user.role === ROLES.EMPLOYEE && returnDoc.branch._id.toString() !== req.branchId.toString()) {
        return res.status(403).json({
            success: false,
            message: 'Access denied'
        });
    }

    res.status(200).json({
        success: true,
        data: returnDoc
    });
});

/**
 * @desc    Get return statistics
 * @route   GET /api/returns/stats
 * @access  Private
 */
const getReturnStats = asyncHandler(async (req, res) => {
    const query = {};

    if (req.user.role === ROLES.EMPLOYEE) {
        query.branch = req.branchId;
    }

    const [pending, approved, completed, rejected, totalRefunds] = await Promise.all([
        Return.countDocuments({ ...query, status: 'pending' }),
        Return.countDocuments({ ...query, status: 'approved' }),
        Return.countDocuments({ ...query, status: 'completed' }),
        Return.countDocuments({ ...query, status: 'rejected' }),
        Return.aggregate([
            { $match: { ...query, status: 'completed' } },
            { $group: { _id: null, total: { $sum: '$refundAmount' } } }
        ])
    ]);

    res.status(200).json({
        success: true,
        data: {
            pending,
            approved,
            completed,
            rejected,
            totalRefunds: totalRefunds[0]?.total || 0
        }
    });
});

module.exports = {
    checkEligibility,
    searchSale,
    createReturn,
    processReturn,
    getReturns,
    getReturn,
    getReturnStats
};
