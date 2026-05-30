const express = require('express');
const router = express.Router();

const {
    getDefects,
    getDefect,
    createDefect,
    approveDefect,
    rejectDefect,
    getPendingCount,
    getMyReports
} = require('../controllers/defectController');

const { protect, adminOnly } = require('../middleware/auth');
const { branchIsolation } = require('../middleware/branchIsolation');

// All routes require authentication
router.use(protect);
router.use(branchIsolation);

// Employee routes
router.post('/', createDefect);
router.get('/my-reports', getMyReports);

// Admin only routes (must be before /:id to avoid conflicts)
router.get('/pending-count', adminOnly, getPendingCount);

// Both admin and employee can view (with branch isolation)
router.get('/', getDefects);
router.get('/:id', getDefect);

// Admin only actions
router.put('/:id/approve', adminOnly, approveDefect);
router.put('/:id/reject', adminOnly, rejectDefect);

module.exports = router;
