const express = require('express');
const router = express.Router();

const {
    getBranches,
    getBranch,
    createBranch,
    updateBranch,
    deleteBranch,
    getBranchStats
} = require('../controllers/branchController');

const { protect, adminOnly } = require('../middleware/auth');

// All routes require authentication and admin access
router.use(protect);
router.use(adminOnly);

router.route('/')
    .get(getBranches)
    .post(createBranch);

router.route('/:id')
    .get(getBranch)
    .put(updateBranch)
    .delete(deleteBranch);

router.get('/:id/stats', getBranchStats);

module.exports = router;
