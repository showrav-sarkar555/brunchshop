const express = require('express');
const router = express.Router();

const {
    getDashboardStats,
    getSalesReport,
    getTopProducts,
    getBranchComparison,
    getInventoryReport,
    getEmployeePerformance
} = require('../controllers/reportController');

const { protect, adminOnly } = require('../middleware/auth');
const { branchIsolation } = require('../middleware/branchIsolation');

// All routes require authentication
router.use(protect);
router.use(branchIsolation);

// Routes accessible by both admin and employees (with branch isolation)
router.get('/dashboard', getDashboardStats);
router.get('/sales', getSalesReport);
router.get('/top-products', getTopProducts);
router.get('/inventory', getInventoryReport);

// Admin only routes
router.get('/branch-comparison', adminOnly, getBranchComparison);
router.get('/employee-performance', adminOnly, getEmployeePerformance);

module.exports = router;
