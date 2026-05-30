const express = require('express');
const router = express.Router();

const {
    createSale,
    getSales,
    getSale,
    refundSale,
    getTodaySummary,
    getByInvoice,
    updatePaymentStatus
} = require('../controllers/salesController');

const { protect, adminOnly } = require('../middleware/auth');
const { branchIsolation } = require('../middleware/branchIsolation');

// All routes require authentication
router.use(protect);
router.use(branchIsolation);

// Routes accessible by employees and admin
router.post('/', createSale);
router.get('/', getSales);
router.get('/today-summary', getTodaySummary);
router.get('/invoice/:invoiceNumber', getByInvoice);
router.get('/:id', getSale);
router.patch('/:id/payment-status', updatePaymentStatus);

// Admin only routes
router.post('/:id/refund', adminOnly, refundSale);

module.exports = router;
