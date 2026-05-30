const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const Branch = require('../models/Branch');
const { asyncHandler } = require('../middleware/errorHandler');
const { PRODUCT_STATUS } = require('../config/constants');

/**
 * @desc    Get all products
 * @route   GET /api/products
 * @access  Private (Admin: all, Employee: branch products)
 */
const getProducts = asyncHandler(async (req, res) => {
    const { 
        status, 
        category, 
        search, 
        minPrice, 
        maxPrice,
        page = 1, 
        limit = 20,
        sort = '-createdAt'
    } = req.query;

    const query = {};

    if (status) query.status = status;
    if (category) query.category = new RegExp(category, 'i');
    if (search) {
        query.$or = [
            { name: new RegExp(search, 'i') },
            { sku: new RegExp(search, 'i') },
            { barcode: new RegExp(search, 'i') }
        ];
    }
    if (minPrice || maxPrice) {
        query.price = {};
        if (minPrice) query.price.$gte = parseFloat(minPrice);
        if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    const products = await Product.find(query)
        .populate('createdBy', 'name')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    const total = await Product.countDocuments(query);

    res.status(200).json({
        success: true,
        count: products.length,
        total,
        pages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        data: products
    });
});

/**
 * @desc    Get single product
 * @route   GET /api/products/:id
 * @access  Private
 */
const getProduct = asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id)
        .populate('createdBy', 'name');

    if (!product) {
        return res.status(404).json({
            success: false,
            message: 'Product not found'
        });
    }

    res.status(200).json({
        success: true,
        data: product
    });
});

/**
 * @desc    Create new product
 * @route   POST /api/products
 * @access  Admin
 */
const createProduct = asyncHandler(async (req, res) => {
    req.body.createdBy = req.user._id;

    const product = await Product.create(req.body);

    // Automatically create inventory records for all active branches
    const branches = await Branch.find({ status: 'active' });
    if (branches.length > 0) {
        const inventoryRecords = branches.map(branch => ({
            branch: branch._id,
            product: product._id,
            quantity: 0,
            reorderLevel: 10,
            maxStock: 100
        }));
        await Inventory.insertMany(inventoryRecords, { ordered: false }).catch((err) => {
            // Ignore duplicate key errors if inventory already exists
            console.log('Inventory creation note:', err.message);
        });
    }

    res.status(201).json({
        success: true,
        message: 'Product created successfully',
        data: product
    });
});

/**
 * @desc    Update product
 * @route   PUT /api/products/:id
 * @access  Admin
 */
const updateProduct = asyncHandler(async (req, res) => {
    let product = await Product.findById(req.params.id);

    if (!product) {
        return res.status(404).json({
            success: false,
            message: 'Product not found'
        });
    }

    product = await Product.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        success: true,
        message: 'Product updated successfully',
        data: product
    });
});

/**
 * @desc    Delete product
 * @route   DELETE /api/products/:id
 * @access  Admin
 */
const deleteProduct = asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);

    if (!product) {
        return res.status(404).json({
            success: false,
            message: 'Product not found'
        });
    }

    // Check if product has inventory
    const Inventory = require('../models/Inventory');
    const hasInventory = await Inventory.findOne({ product: product._id, quantity: { $gt: 0 } });

    if (hasInventory) {
        // Set to discontinued instead of delete
        product.status = PRODUCT_STATUS.DISCONTINUED;
        await product.save();

        return res.status(200).json({
            success: true,
            message: 'Product marked as discontinued (has existing inventory)',
            data: product
        });
    }

    await product.deleteOne();

    res.status(200).json({
        success: true,
        message: 'Product deleted successfully'
    });
});

/**
 * @desc    Get product categories
 * @route   GET /api/products/categories
 * @access  Private
 */
const getCategories = asyncHandler(async (req, res) => {
    const categories = await Product.distinct('category', { 
        status: PRODUCT_STATUS.ACTIVE 
    });

    res.status(200).json({
        success: true,
        data: categories.sort()
    });
});

/**
 * @desc    Search products by barcode
 * @route   GET /api/products/barcode/:barcode
 * @access  Private
 */
const getByBarcode = asyncHandler(async (req, res) => {
    const product = await Product.findOne({ 
        barcode: req.params.barcode,
        status: PRODUCT_STATUS.ACTIVE
    });

    if (!product) {
        return res.status(404).json({
            success: false,
            message: 'Product not found'
        });
    }

    res.status(200).json({
        success: true,
        data: product
    });
});

module.exports = {
    getProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
    getCategories,
    getByBarcode
};
