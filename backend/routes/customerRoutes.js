const express = require('express');
const router = express.Router();

const {
    getCustomers,
    getCustomer,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    adjustPoints,
    getStats
} = require('../controllers/customerController');

const { protect, adminOnly } = require('../middleware/auth');

router.use(protect);

// Both admin & employee can search/create customers (POS needs this)
router.route('/')
    .get(getCustomers)
    .post(createCustomer);

router.get('/stats/summary', adminOnly, getStats);

router.route('/:id')
    .get(getCustomer)
    .put(adminOnly, updateCustomer)
    .delete(adminOnly, deleteCustomer);

router.post('/:id/adjust-points', adminOnly, adjustPoints);

module.exports = router;
