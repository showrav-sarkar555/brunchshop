const express = require('express');
const router = express.Router();
const {
    checkEligibility,
    searchSale,
    createReturn,
    processReturn,
    getReturns,
    getReturn,
    getReturnStats
} = require('../controllers/returnController');
const { protect } = require('../middleware/auth');
const { branchIsolation } = require('../middleware/branchIsolation');

// All routes require authentication
router.use(protect);
router.use(branchIsolation);

// Stats
router.get('/stats', getReturnStats);

// Search and check eligibility
router.get('/search-sale', searchSale);
router.get('/check-eligibility/:saleId', checkEligibility);

// CRUD operations
router.route('/')
    .get(getReturns)
    .post(createReturn);

router.route('/:id')
    .get(getReturn);

router.put('/:id/process', processReturn);

module.exports = router;
