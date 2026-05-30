const Offer = require('../models/Offer');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES, OFFER_SCOPE } = require('../config/constants');

/**
 * @desc    Get all offers
 * @route   GET /api/offers
 * @access  Private
 */
const getOffers = asyncHandler(async (req, res) => {
    const { 
        isActive, 
        scope, 
        branchId,
        validOnly,
        page = 1, 
        limit = 20 
    } = req.query;

    const query = {};

    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (scope) query.scope = scope;

    // For employees, only show global offers or offers for their branch
    if (req.user.role === ROLES.EMPLOYEE) {
        query.$or = [
            { scope: OFFER_SCOPE.GLOBAL },
            { branches: { $size: 0 } },  // Empty branches array means all branches
            { branches: { $in: [req.branchId] } }  // Branch ID is in branches array
        ];
    } else if (branchId) {
        query.$or = [
            { scope: OFFER_SCOPE.GLOBAL },
            { branches: { $size: 0 } },
            { branches: { $in: [branchId] } }
        ];
    }

    // Show only currently valid offers
    if (validOnly === 'true') {
        const now = new Date();
        query.isActive = true;
        query.startDate = { $lte: now };
        query.endDate = { $gte: now };
    }

    const offers = await Offer.find(query)
        .populate('branches', 'name code')
        .populate('products', 'name sku')
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Offer.countDocuments(query);

    res.status(200).json({
        success: true,
        count: offers.length,
        total,
        pages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        data: offers
    });
});

/**
 * @desc    Get single offer
 * @route   GET /api/offers/:id
 * @access  Private
 */
const getOffer = asyncHandler(async (req, res) => {
    const offer = await Offer.findById(req.params.id)
        .populate('branches', 'name code')
        .populate('products', 'name sku price')
        .populate('createdBy', 'name');

    if (!offer) {
        return res.status(404).json({
            success: false,
            message: 'Offer not found'
        });
    }

    res.status(200).json({
        success: true,
        data: offer
    });
});

/**
 * @desc    Create new offer
 * @route   POST /api/offers
 * @access  Admin
 */
const createOffer = asyncHandler(async (req, res) => {
    req.body.createdBy = req.user._id;

    // Validate dates
    if (new Date(req.body.startDate) >= new Date(req.body.endDate)) {
        return res.status(400).json({
            success: false,
            message: 'End date must be after start date'
        });
    }

    const offer = await Offer.create(req.body);

    res.status(201).json({
        success: true,
        message: 'Offer created successfully',
        data: offer
    });
});

/**
 * @desc    Update offer
 * @route   PUT /api/offers/:id
 * @access  Admin
 */
const updateOffer = asyncHandler(async (req, res) => {
    let offer = await Offer.findById(req.params.id);

    if (!offer) {
        return res.status(404).json({
            success: false,
            message: 'Offer not found'
        });
    }

    // Validate dates if updating
    if (req.body.startDate && req.body.endDate) {
        if (new Date(req.body.startDate) >= new Date(req.body.endDate)) {
            return res.status(400).json({
                success: false,
                message: 'End date must be after start date'
            });
        }
    }

    offer = await Offer.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        success: true,
        message: 'Offer updated successfully',
        data: offer
    });
});

/**
 * @desc    Delete offer
 * @route   DELETE /api/offers/:id
 * @access  Admin
 */
const deleteOffer = asyncHandler(async (req, res) => {
    const offer = await Offer.findById(req.params.id);

    if (!offer) {
        return res.status(404).json({
            success: false,
            message: 'Offer not found'
        });
    }

    // If offer has been used, deactivate instead of delete
    if (offer.usedCount > 0) {
        offer.isActive = false;
        await offer.save();

        return res.status(200).json({
            success: true,
            message: 'Offer deactivated (has usage history)',
            data: offer
        });
    }

    await offer.deleteOne();

    res.status(200).json({
        success: true,
        message: 'Offer deleted successfully'
    });
});

/**
 * @desc    Validate offer code
 * @route   POST /api/offers/validate
 * @access  Private
 */
const validateCode = asyncHandler(async (req, res) => {
    const { code, branchId, amount, productIds } = req.body;

    const offer = await Offer.findOne({ code: code.toUpperCase(), isActive: true });

    if (!offer) {
        return res.status(404).json({
            success: false,
            message: 'Invalid offer code'
        });
    }

    // Check if offer is valid
    if (!offer.isValid) {
        return res.status(400).json({
            success: false,
            message: 'Offer has expired or reached usage limit'
        });
    }

    // Check branch restriction
    if (offer.scope === OFFER_SCOPE.BRANCH && !offer.branches.includes(branchId)) {
        return res.status(400).json({
            success: false,
            message: 'Offer not valid for this branch'
        });
    }

    // Check product restriction
    if (offer.products.length > 0 && productIds) {
        const hasValidProduct = productIds.some(pid => 
            offer.products.map(p => p.toString()).includes(pid)
        );
        if (!hasValidProduct) {
            return res.status(400).json({
                success: false,
                message: 'Offer not applicable for these products'
            });
        }
    }

    // Calculate discount
    const discount = offer.calculateDiscount(amount || 0);

    res.status(200).json({
        success: true,
        valid: true,
        data: {
            offer: {
                id: offer._id,
                name: offer.name,
                type: offer.type,
                value: offer.value
            },
            discount,
            message: `Discount: ${offer.type === 'percentage' ? offer.value + '%' : '$' + offer.value}`
        }
    });
});

/**
 * @desc    Toggle offer status
 * @route   PATCH /api/offers/:id/toggle
 * @access  Admin
 */
const toggleStatus = asyncHandler(async (req, res) => {
    const offer = await Offer.findById(req.params.id);

    if (!offer) {
        return res.status(404).json({
            success: false,
            message: 'Offer not found'
        });
    }

    offer.isActive = !offer.isActive;
    await offer.save();

    res.status(200).json({
        success: true,
        message: `Offer ${offer.isActive ? 'activated' : 'deactivated'} successfully`,
        data: { isActive: offer.isActive }
    });
});

/**
 * @desc    Get applicable offers for POS
 * @route   GET /api/offers/applicable
 * @access  Private
 */
const getApplicableOffers = asyncHandler(async (req, res) => {
    const branchId = req.branchId || req.query.branchId;
    const { productIds, amount } = req.query;

    const now = new Date();
    const query = {
        isActive: true,
        startDate: { $lte: now },
        endDate: { $gte: now },
        $or: [
            { scope: OFFER_SCOPE.GLOBAL },
            { branches: branchId }
        ]
    };

    if (amount) {
        query.minPurchase = { $lte: parseFloat(amount) };
    }

    const offers = await Offer.find(query)
        .select('name description type value code minPurchase maxDiscount')
        .sort({ value: -1 });

    res.status(200).json({
        success: true,
        count: offers.length,
        data: offers
    });
});

/**
 * @desc    Get active offers (currently valid)
 * @route   GET /api/offers/active
 * @access  Private
 */
const getActiveOffers = asyncHandler(async (req, res) => {
    const now = new Date();
    
    const query = {
        isActive: true,
        startDate: { $lte: now },
        endDate: { $gte: now }
    };

    // For employees, only show global offers or offers for their branch
    if (req.user.role === ROLES.EMPLOYEE) {
        query.$or = [
            { scope: OFFER_SCOPE.GLOBAL },
            { branches: { $size: 0 } },  // Empty branches array means all branches
            { branches: { $in: [req.branchId] } }  // Branch ID is in branches array
        ];
        console.log('Employee branch filter - branchId:', req.branchId);
        console.log('Query:', JSON.stringify(query, null, 2));
    }

    const offers = await Offer.find(query)
        .populate('branches', 'name code')
        .populate('products', 'name sku price')
        .sort({ createdAt: -1 });

    console.log('Found offers:', offers.length);
    offers.forEach(o => {
        console.log(`  - ${o.name}, scope: ${o.scope}, branches:`, o.branches.map(b => b.code));
    });

    res.status(200).json({
        success: true,
        count: offers.length,
        data: offers
    });
});

module.exports = {
    getOffers,
    getOffer,
    createOffer,
    updateOffer,
    deleteOffer,
    validateCode,
    toggleStatus,
    getApplicableOffers,
    getActiveOffers
};
