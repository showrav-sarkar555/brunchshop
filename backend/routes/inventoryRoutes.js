const express = require('express');
const router = express.Router();

const {
    getInventory,
    getInventoryItem,
    setInventory,
    adjustInventory,
    bulkSetInventory,
    getLowStock
} = require('../controllers/inventoryController');

const { protect, adminOnly } = require('../middleware/auth');
const { branchIsolation } = require('../middleware/branchIsolation');

// All routes require authentication
router.use(protect);
router.use(branchIsolation);

// Routes accessible by both admin and employees (with branch isolation)
router.get('/', getInventory);
router.get('/low-stock', getLowStock);

// Admin only routes
router.post('/', adminOnly, setInventory);
router.put('/adjust', adminOnly, adjustInventory);
router.put('/:id/adjust', adminOnly, adjustInventory);
router.post('/bulk', adminOnly, bulkSetInventory);

// This must come last to avoid conflicts
router.get('/:id', getInventoryItem);

module.exports = router;
