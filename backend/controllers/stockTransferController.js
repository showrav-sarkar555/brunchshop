const mongoose = require('mongoose');
const StockTransfer = require('../models/StockTransfer');
const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES } = require('../config/constants');

/**
 * @desc    List stock transfers
 * @route   GET /api/stock-transfers
 */
const list = asyncHandler(async (req, res) => {
    const { status, branchId, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.status = status;
    if (branchId) {
        query.$or = [{ fromBranch: branchId }, { toBranch: branchId }];
    }
    // Branch managers/employees see only their branch transfers
    if (req.user.role === ROLES.EMPLOYEE) {
        const myBranch = req.user.branch?._id || req.user.branch;
        query.$or = [{ fromBranch: myBranch }, { toBranch: myBranch }];
    }

    const transfers = await StockTransfer.find(query)
        .populate('fromBranch', 'name code')
        .populate('toBranch', 'name code')
        .populate('createdBy', 'name')
        .populate('approvedBy', 'name')
        .populate('completedBy', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await StockTransfer.countDocuments(query);

    res.status(200).json({
        success: true, count: transfers.length, total,
        pages: Math.ceil(total / limit), currentPage: parseInt(page),
        data: transfers
    });
});

/**
 * @desc    Get one transfer
 * @route   GET /api/stock-transfers/:id
 */
const getOne = asyncHandler(async (req, res) => {
    const t = await StockTransfer.findById(req.params.id)
        .populate('fromBranch', 'name code')
        .populate('toBranch', 'name code')
        .populate('createdBy', 'name')
        .populate('approvedBy', 'name')
        .populate('completedBy', 'name')
        .populate('items.product', 'name sku');
    if (!t) return res.status(404).json({ success: false, message: 'Transfer not found' });
    res.status(200).json({ success: true, data: t });
});

/**
 * @desc    Create a transfer (admin) — deducts from source immediately, holds in transit
 * @route   POST /api/stock-transfers
 */
const create = asyncHandler(async (req, res) => {
    const { fromBranch, toBranch, items, notes } = req.body;

    if (!fromBranch || !toBranch || fromBranch === toBranch) {
        return res.status(400).json({ success: false, message: 'fromBranch and toBranch are required and must differ' });
    }
    if (!items || !items.length) {
        return res.status(400).json({ success: false, message: 'At least one item is required' });
    }

    // Validate stock + build snapshot items
    const enrichedItems = [];
    for (const it of items) {
        const productId = it.product || it.productId;
        const qty = parseInt(it.quantity, 10);
        if (!productId || !Number.isFinite(qty) || qty <= 0) {
            return res.status(400).json({ success: false, message: 'Invalid item' });
        }
        const product = await Product.findById(productId);
        if (!product) return res.status(400).json({ success: false, message: 'Product not found' });

        const inv = await Inventory.findOne({ branch: fromBranch, product: productId });
        if (!inv || inv.quantity < qty) {
            return res.status(400).json({
                success: false,
                message: `Insufficient stock for ${product.name} at source branch (have ${inv?.quantity || 0}, need ${qty})`
            });
        }
        enrichedItems.push({
            product: product._id, productName: product.name, sku: product.sku, quantity: qty
        });
    }

    // Best-effort sequential operations (standalone MongoDB doesn't support transactions)
    const deducted = [];
    try {
        for (const it of enrichedItems) {
            await Inventory.updateStock(fromBranch, it.product, -it.quantity);
            deducted.push(it);
        }

        const transfer = await StockTransfer.create({
            fromBranch, toBranch, items: enrichedItems, notes,
            status: 'in_transit',
            createdBy: req.user._id,
            approvedBy: req.user._id,
            dispatchedAt: new Date()
        });

        const populated = await StockTransfer.findById(transfer._id)
            .populate('fromBranch', 'name code').populate('toBranch', 'name code');
        res.status(201).json({ success: true, message: 'Transfer dispatched', data: populated });
    } catch (e) {
        // Best-effort rollback: restore any deducted stock
        for (const it of deducted) {
            try { await Inventory.updateStock(fromBranch, it.product, it.quantity); } catch (_) {}
        }
        throw e;
    }
});

/**
 * @desc    Mark transfer received → adds to destination, sets completed
 * @route   POST /api/stock-transfers/:id/complete
 */
const complete = asyncHandler(async (req, res) => {
    const t = await StockTransfer.findById(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: 'Transfer not found' });
    if (t.status !== 'in_transit') {
        return res.status(400).json({ success: false, message: `Cannot complete transfer in status ${t.status}` });
    }

    const added = [];
    try {
        for (const it of t.items) {
            await Inventory.updateStock(t.toBranch, it.product, it.quantity);
            added.push(it);
        }
        t.status = 'completed';
        t.completedAt = new Date();
        t.completedBy = req.user._id;
        await t.save();
        res.status(200).json({ success: true, message: 'Transfer completed', data: t });
    } catch (e) {
        // Rollback added stock
        for (const it of added) {
            try { await Inventory.updateStock(t.toBranch, it.product, -it.quantity); } catch (_) {}
        }
        throw e;
    }
});

/**
 * @desc    Cancel a pending/in_transit transfer → restore source stock
 * @route   POST /api/stock-transfers/:id/cancel
 */
const cancel = asyncHandler(async (req, res) => {
    const { reason } = req.body;
    const t = await StockTransfer.findById(req.params.id);
    if (!t) return res.status(404).json({ success: false, message: 'Transfer not found' });
    if (t.status === 'completed' || t.status === 'cancelled') {
        return res.status(400).json({ success: false, message: `Cannot cancel transfer in status ${t.status}` });
    }

    const restored = [];
    try {
        if (t.status === 'in_transit') {
            for (const it of t.items) {
                await Inventory.updateStock(t.fromBranch, it.product, it.quantity);
                restored.push(it);
            }
        }
        t.status = 'cancelled';
        t.cancelledAt = new Date();
        t.cancellationReason = reason || '';
        await t.save();
        res.status(200).json({ success: true, message: 'Transfer cancelled', data: t });
    } catch (e) {
        // Rollback restored stock
        for (const it of restored) {
            try { await Inventory.updateStock(t.fromBranch, it.product, -it.quantity); } catch (_) {}
        }
        throw e;
    }
});

module.exports = { list, getOne, create, complete, cancel };
