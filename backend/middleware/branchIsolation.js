const { ROLES } = require('../config/constants');

/**
 * Branch Isolation Middleware
 * Ensures employees can only access data from their assigned branch
 * Admins have unrestricted access
 */
const branchIsolation = (req, res, next) => {
    // Admin has no branch restrictions
    if (req.user.role === ROLES.ADMIN) {
        req.branchFilter = {}; // No filter for admin
        req.branchId = req.query.branchId || req.body.branchId || null;
        return next();
    }

    // Employee must have a branch assigned
    if (!req.user.branch) {
        return res.status(403).json({
            success: false,
            message: 'You are not assigned to any branch'
        });
    }

    // Set branch filter for all queries
    const branchId = req.user.branch._id || req.user.branch;
    req.branchFilter = { branch: branchId };
    req.branchId = branchId;

    // Prevent employees from accessing other branches
    if (req.query.branchId && req.query.branchId !== branchId.toString()) {
        return res.status(403).json({
            success: false,
            message: 'Access denied. You can only access your branch data.'
        });
    }

    if (req.body.branchId && req.body.branchId !== branchId.toString()) {
        return res.status(403).json({
            success: false,
            message: 'Access denied. You can only modify your branch data.'
        });
    }

    // Override any branch ID in request with user's branch
    if (req.body.branchId) {
        req.body.branchId = branchId;
    }

    next();
};

/**
 * Validate Branch Access
 * Use this when a branch ID is required in params
 */
const validateBranchAccess = (req, res, next) => {
    const requestedBranchId = req.params.branchId || req.query.branchId || req.body.branchId;

    // Admin can access any branch
    if (req.user.role === ROLES.ADMIN) {
        req.targetBranchId = requestedBranchId;
        return next();
    }

    // Employee can only access their own branch
    const userBranchId = (req.user.branch._id || req.user.branch).toString();

    if (requestedBranchId && requestedBranchId !== userBranchId) {
        return res.status(403).json({
            success: false,
            message: 'Access denied. You can only access your assigned branch.'
        });
    }

    req.targetBranchId = userBranchId;
    next();
};

/**
 * Auto-attach branch ID to request body
 * For creating records that need branch association
 */
const attachBranchId = (req, res, next) => {
    if (req.user.role === ROLES.EMPLOYEE) {
        req.body.branch = req.user.branch._id || req.user.branch;
    }
    next();
};

module.exports = {
    branchIsolation,
    validateBranchAccess,
    attachBranchId
};
