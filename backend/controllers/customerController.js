const Customer = require('../models/Customer');
const Sale = require('../models/Sale');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES } = require('../config/constants');

/**
 * @desc    Get customers (with optional search). Employees may search by phone.
 * @route   GET /api/customers
 * @access  Private (Admin: all, Employee: search-only via ?phone= or ?search=)
 */
const getCustomers = asyncHandler(async (req, res) => {
    const { search, phone, tier, page = 1, limit = 20 } = req.query;

    // Employees can search but not list everything
    if (req.user.role === ROLES.EMPLOYEE && !search && !phone) {
        return res.status(200).json({ success: true, count: 0, total: 0, data: [] });
    }

    const query = { isActive: true };
    if (phone) query.phone = new RegExp('^' + phone, 'i');
    if (tier) query.tier = tier;
    if (search) {
        query.$or = [
            { name: new RegExp(search, 'i') },
            { phone: new RegExp(search, 'i') },
            { email: new RegExp(search, 'i') }
        ];
    }

    const customers = await Customer.find(query)
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Customer.countDocuments(query);

    res.status(200).json({
        success: true,
        count: customers.length,
        total,
        pages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        data: customers
    });
});

/**
 * @desc    Get a single customer with recent purchases
 * @route   GET /api/customers/:id
 */
const getCustomer = asyncHandler(async (req, res) => {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
        return res.status(404).json({ success: false, message: 'Customer not found' });
    }
    const recentSales = await Sale.find({ customer: customer._id })
        .sort({ createdAt: -1 }).limit(10)
        .populate('branch', 'name code')
        .populate('employee', 'name');

    res.status(200).json({ success: true, data: { ...customer.toObject(), recentSales } });
});

/**
 * @desc    Create customer
 * @route   POST /api/customers
 */
const createCustomer = asyncHandler(async (req, res) => {
    const { name, phone, email, address, notes } = req.body;
    if (!name || !phone) {
        return res.status(400).json({ success: false, message: 'Name and phone are required' });
    }

    // Reuse if existing
    const existing = await Customer.findOne({ phone });
    if (existing) {
        return res.status(200).json({ success: true, message: 'Customer already exists', data: existing });
    }

    const homeBranch = req.user.branch?._id || req.user.branch;
    const customer = await Customer.create({
        name, phone, email, address, notes,
        homeBranch,
        createdBy: req.user._id
    });

    res.status(201).json({ success: true, message: 'Customer created', data: customer });
});

/**
 * @desc    Update customer
 * @route   PUT /api/customers/:id
 */
const updateCustomer = asyncHandler(async (req, res) => {
    const updates = (({ name, phone, email, address, notes, isActive }) =>
        ({ name, phone, email, address, notes, isActive }))(req.body);
    Object.keys(updates).forEach(k => updates[k] === undefined && delete updates[k]);

    const customer = await Customer.findByIdAndUpdate(req.params.id, updates, {
        new: true, runValidators: true
    });
    if (!customer) {
        return res.status(404).json({ success: false, message: 'Customer not found' });
    }
    res.status(200).json({ success: true, message: 'Customer updated', data: customer });
});

/**
 * @desc    Delete (soft) customer
 * @route   DELETE /api/customers/:id
 */
const deleteCustomer = asyncHandler(async (req, res) => {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
        return res.status(404).json({ success: false, message: 'Customer not found' });
    }
    customer.isActive = false;
    await customer.save();
    res.status(200).json({ success: true, message: 'Customer deactivated' });
});

/**
 * @desc    Manual loyalty adjustment (admin only)
 * @route   POST /api/customers/:id/adjust-points
 */
const adjustPoints = asyncHandler(async (req, res) => {
    const { points = 0, reason = '' } = req.body;
    const delta = parseInt(points, 10);
    if (!Number.isFinite(delta) || delta === 0) {
        return res.status(400).json({ success: false, message: 'Provide a non-zero integer for points' });
    }
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    customer.loyaltyPoints = Math.max(0, customer.loyaltyPoints + delta);
    customer.notes = ((customer.notes || '') + `\n[Adjustment ${delta} pts by ${req.user.name}: ${reason}]`).trim();
    await customer.save();

    res.status(200).json({ success: true, message: 'Loyalty points adjusted', data: customer });
});

/**
 * @desc    Customers stats summary (admin)
 * @route   GET /api/customers/stats/summary
 */
const getStats = asyncHandler(async (req, res) => {
    const [total, byTier, topSpenders] = await Promise.all([
        Customer.countDocuments({ isActive: true }),
        Customer.aggregate([
            { $match: { isActive: true } },
            { $group: { _id: '$tier', count: { $sum: 1 } } }
        ]),
        Customer.find({ isActive: true })
            .sort({ totalSpent: -1 }).limit(10)
            .select('name phone tier totalSpent loyaltyPoints')
    ]);
    res.status(200).json({
        success: true,
        data: { total, byTier, topSpenders }
    });
});

module.exports = {
    getCustomers,
    getCustomer,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    adjustPoints,
    getStats
};
