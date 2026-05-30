const Sale = require('../models/Sale');
const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
const Offer = require('../models/Offer');
const Customer = require('../models/Customer');
const mongoose = require('mongoose');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES, SALE_STATUS } = require('../config/constants');

// Loyalty config
const POINTS_PER_TAKA = 1 / 100;        // 1 point per ৳100 spent
const POINT_REDEEM_VALUE = 1;           // 1 point = ৳1 discount

/**
 * @desc    Create a new sale (POS transaction)
 * @route   POST /api/sales
 * @access  Private (Employee)
 */
const createSale = asyncHandler(async (req, res) => {
    const { 
        items, 
        paymentMethod = 'cash', 
        paymentStatus = 'paid',
        amountPaid,
        customerName,
        customerPhone,
        customerId,
        loyaltyPointsToRedeem = 0,
        notes,
        appliedOfferCode
    } = req.body;

    // Get branch ID
    const branchId = req.branchId || req.user.branch._id || req.user.branch;

    if (!items || items.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'At least one item is required'
        });
    }

    try {
        // Check stock availability and get product details
        const saleItems = [];
        let subtotal = 0;
        let totalDiscount = 0;

        for (const item of items) {
            // Support both 'productId' and 'product' field names from frontend
            const productId = item.productId || item.product;
            
            const inventory = await Inventory.findOne({
                branch: branchId,
                product: productId
            }).populate('product');

            if (!inventory) {
                throw new Error(`Product not available at this branch`);
            }

            if (inventory.quantity < item.quantity) {
                throw new Error(`Insufficient stock for ${inventory.product.name}. Available: ${inventory.quantity}`);
            }

            const product = inventory.product;
            let unitPrice = product.price;
            let itemDiscount = 0;

            // Check for applicable offers
            if (item.offerId) {
                const offer = await Offer.findById(item.offerId);
                if (offer && offer.isValid) {
                    itemDiscount = offer.calculateDiscount(unitPrice * item.quantity);
                }
            }

            const itemSubtotal = (unitPrice * item.quantity) - itemDiscount;

            saleItems.push({
                product: product._id,
                productName: product.name,
                sku: product.sku,
                quantity: item.quantity,
                unitPrice,
                discount: itemDiscount,
                discountType: item.discountType || 'fixed',
                appliedOffer: item.offerId,
                subtotal: itemSubtotal
            });

            subtotal += unitPrice * item.quantity;
            totalDiscount += itemDiscount;

            // Deduct from inventory
            await Inventory.updateStock(branchId, product._id, -item.quantity);
        }

        // Apply order-level discount if offer code provided
        if (appliedOfferCode) {
            const offer = await Offer.findOne({ code: appliedOfferCode, isActive: true });
            if (offer && offer.isValid) {
                const orderDiscount = offer.calculateDiscount(subtotal - totalDiscount);
                totalDiscount += orderDiscount;
                offer.usedCount += 1;
                await offer.save();
            }
        }

        // Resolve customer (by id, or auto-create from name+phone if provided)
        let customerDoc = null;
        if (customerId) {
            customerDoc = await Customer.findById(customerId);
        } else if (customerPhone) {
            customerDoc = await Customer.findOne({ phone: customerPhone });
            if (!customerDoc && customerName) {
                customerDoc = await Customer.create({
                    name: customerName,
                    phone: customerPhone,
                    homeBranch: branchId,
                    createdBy: req.user._id
                });
            }
        }

        // Loyalty redemption (1 point = ৳1, capped at customer balance and pre-tax remainder)
        let loyaltyDiscount = 0;
        let pointsRedeemed = 0;
        if (customerDoc && loyaltyPointsToRedeem > 0) {
            const maxRedeem = Math.min(
                Math.floor(loyaltyPointsToRedeem),
                customerDoc.loyaltyPoints,
                Math.max(0, Math.floor(subtotal - totalDiscount)) // Cannot exceed remaining
            );
            if (maxRedeem > 0) {
                loyaltyDiscount = maxRedeem * POINT_REDEEM_VALUE;
                pointsRedeemed = maxRedeem;
                totalDiscount += loyaltyDiscount;
            }
        }

        // Calculate totals
        const taxRate = 0; // Can be configured per branch
        const taxAmount = ((subtotal - totalDiscount) * taxRate) / 100;
        const grandTotal = subtotal - totalDiscount + taxAmount;
        const changeGiven = amountPaid ? Math.max(0, amountPaid - grandTotal) : 0;

        // Loyalty earned (1 point per ৳100 of grandTotal)
        const pointsEarned = Math.floor(grandTotal * POINTS_PER_TAKA);

        // Generate invoice number
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(now);
        endOfDay.setHours(23, 59, 59, 999);
        const count = await Sale.countDocuments({
            createdAt: {
                $gte: startOfDay,
                $lt: endOfDay
            }
        });
        const invoiceNumber = `INV-${dateStr}-${String(count + 1).padStart(5, '0')}`;

        // Create sale
        const sale = await Sale.create({
            invoiceNumber,
            branch: branchId,
            employee: req.user._id,
            items: saleItems,
            subtotal,
            taxRate,
            taxAmount,
            totalDiscount,
            grandTotal,
            paymentMethod,
            paymentStatus,
            amountPaid: amountPaid || grandTotal,
            changeGiven,
            customer: customerDoc?._id,
            customerName: customerDoc?.name || customerName,
            customerPhone: customerDoc?.phone || customerPhone,
            loyaltyPointsEarned: customerDoc ? pointsEarned : 0,
            loyaltyPointsRedeemed: pointsRedeemed,
            loyaltyDiscount,
            notes
        });

        // Update customer aggregates
        if (customerDoc) {
            customerDoc.loyaltyPoints = Math.max(0, customerDoc.loyaltyPoints - pointsRedeemed + pointsEarned);
            customerDoc.totalSpent = (customerDoc.totalSpent || 0) + grandTotal;
            customerDoc.totalPurchases = (customerDoc.totalPurchases || 0) + 1;
            customerDoc.lastPurchaseAt = new Date();
            customerDoc.recalculateTier();
            await customerDoc.save();
        }

        // Populate the sale for response
        const populatedSale = await Sale.findById(sale._id)
            .populate('branch', 'name code')
            .populate('employee', 'name');

        res.status(201).json({
            success: true,
            message: 'Sale completed successfully',
            data: populatedSale
        });
    } catch (error) {
        throw error;
    }
});

/**
 * @desc    Get all sales
 * @route   GET /api/sales
 * @access  Private
 */
const getSales = asyncHandler(async (req, res) => {
    const {
        branchId,
        startDate,
        endDate,
        status,
        employeeId,
        page = 1,
        limit = 20
    } = req.query;

    // Build query with branch isolation
    let query = { ...req.branchFilter };

    if (req.user.role === ROLES.ADMIN && branchId) {
        query.branch = branchId;
    }

    if (status) query.status = status;
    if (employeeId) query.employee = employeeId;

    if (startDate || endDate) {
        query.createdAt = {};
        if (startDate) query.createdAt.$gte = new Date(startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            query.createdAt.$lte = end;
        }
    }

    const sales = await Sale.find(query)
        .populate('branch', 'name code')
        .populate('employee', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Sale.countDocuments(query);

    res.status(200).json({
        success: true,
        count: sales.length,
        total,
        pages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        data: sales
    });
});

/**
 * @desc    Get single sale
 * @route   GET /api/sales/:id
 * @access  Private
 */
const getSale = asyncHandler(async (req, res) => {
    const sale = await Sale.findById(req.params.id)
        .populate('branch', 'name code address')
        .populate('employee', 'name email')
        .populate('items.product', 'name sku image');

    if (!sale) {
        return res.status(404).json({
            success: false,
            message: 'Sale not found'
        });
    }

    // Check branch access for employees
    if (req.user.role === ROLES.EMPLOYEE) {
        const userBranchId = (req.user.branch._id || req.user.branch).toString();
        if (sale.branch._id.toString() !== userBranchId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
    }

    res.status(200).json({
        success: true,
        data: sale
    });
});

/**
 * @desc    Refund a sale
 * @route   POST /api/sales/:id/refund
 * @access  Admin
 */
const refundSale = asyncHandler(async (req, res) => {
    const { reason } = req.body;

    const sale = await Sale.findById(req.params.id);

    if (!sale) {
        return res.status(404).json({
            success: false,
            message: 'Sale not found'
        });
    }

    if (sale.status === SALE_STATUS.REFUNDED) {
        return res.status(400).json({
            success: false,
            message: 'Sale already refunded'
        });
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        // Restore inventory
        for (const item of sale.items) {
            await Inventory.updateStock(sale.branch, item.product, item.quantity, session);
        }

        // Update sale status
        sale.status = SALE_STATUS.REFUNDED;
        sale.refundReason = reason;
        sale.refundedAt = new Date();
        sale.refundedBy = req.user._id;
        await sale.save({ session });

        await session.commitTransaction();

        res.status(200).json({
            success: true,
            message: 'Sale refunded successfully',
            data: sale
        });
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
});

/**
 * @desc    Get today's sales summary
 * @route   GET /api/sales/today-summary
 * @access  Private
 */
const getTodaySummary = asyncHandler(async (req, res) => {
    const branchId = req.user.role === ROLES.ADMIN ? req.query.branchId : req.branchId;
    const summary = await Sale.getDailySummary(branchId);

    res.status(200).json({
        success: true,
        data: summary
    });
});

/**
 * @desc    Get sales by invoice number
 * @route   GET /api/sales/invoice/:invoiceNumber
 * @access  Private
 */
const getByInvoice = asyncHandler(async (req, res) => {
    const sale = await Sale.findOne({ invoiceNumber: req.params.invoiceNumber })
        .populate('branch', 'name code')
        .populate('employee', 'name');

    if (!sale) {
        return res.status(404).json({
            success: false,
            message: 'Sale not found'
        });
    }

    // Check branch access for employees
    if (req.user.role === ROLES.EMPLOYEE) {
        const userBranchId = (req.user.branch._id || req.user.branch).toString();
        if (sale.branch._id.toString() !== userBranchId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
    }

    res.status(200).json({
        success: true,
        data: sale
    });
});

/**
 * @desc    Update payment status
 * @route   PATCH /api/sales/:id/payment-status
 * @access  Private
 */
const updatePaymentStatus = asyncHandler(async (req, res) => {
    const { paymentStatus } = req.body;

    if (!paymentStatus || !['paid', 'pending', 'partial', 'refunded'].includes(paymentStatus)) {
        return res.status(400).json({
            success: false,
            message: 'Valid payment status is required (paid, pending, partial, refunded)'
        });
    }

    const sale = await Sale.findById(req.params.id);

    if (!sale) {
        return res.status(404).json({
            success: false,
            message: 'Sale not found'
        });
    }

    sale.paymentStatus = paymentStatus;
    await sale.save();

    res.status(200).json({
        success: true,
        message: `Payment status updated to ${paymentStatus}`,
        data: sale
    });
});

module.exports = {
    createSale,
    getSales,
    getSale,
    refundSale,
    getTodaySummary,
    getByInvoice,
    updatePaymentStatus
};
