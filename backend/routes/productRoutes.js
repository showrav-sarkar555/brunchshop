const express = require('express');
const router = express.Router();

const {
    getProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
    getCategories,
    getByBarcode
} = require('../controllers/productController');

const { protect, adminOnly } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Public routes (for authenticated users)
router.get('/', getProducts);
router.get('/categories', getCategories);
router.get('/barcode/:barcode', getByBarcode);
router.get('/:id', getProduct);

// Admin only routes
router.post('/', adminOnly, createProduct);
router.put('/:id', adminOnly, updateProduct);
router.delete('/:id', adminOnly, deleteProduct);

module.exports = router;
