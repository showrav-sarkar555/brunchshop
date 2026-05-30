const express = require('express');
const router = express.Router();

const {
    getOffers,
    getOffer,
    createOffer,
    updateOffer,
    deleteOffer,
    validateCode,
    toggleStatus,
    getApplicableOffers,
    getActiveOffers
} = require('../controllers/offerController');

const { protect, adminOnly } = require('../middleware/auth');
const { branchIsolation } = require('../middleware/branchIsolation');

// All routes require authentication
router.use(protect);
router.use(branchIsolation);

// Routes accessible by both admin and employees
router.get('/', getOffers);
router.get('/active', getActiveOffers);
router.get('/applicable', getApplicableOffers);
router.post('/validate', validateCode);
router.get('/:id', getOffer);

// Admin only routes
router.post('/', adminOnly, createOffer);
router.put('/:id', adminOnly, updateOffer);
router.delete('/:id', adminOnly, deleteOffer);
router.patch('/:id/toggle', adminOnly, toggleStatus);

module.exports = router;
