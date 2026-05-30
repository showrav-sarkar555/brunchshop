const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ROLES } = require('../config/constants');

// Generate JWT Token
const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || '7d'
    });
};

// Protect routes - verify JWT
const protect = async (req, res, next) => {
    try {
        let token;

        // Check for token in header
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }
        // Check for token in cookies
        else if (req.cookies && req.cookies.token) {
            token = req.cookies.token;
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Not authorized to access this route. Please login.'
            });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Get user from token
        const user = await User.findById(decoded.id).lean();

        if (!user) {
            // Clear invalid cookie if it exists
            res.clearCookie('token');
            return res.status(401).json({
                success: false,
                message: 'User not found. Please login again.'
            });
        }

        // Check if user is active
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Your account is deactivated. Please contact administrator.'
            });
        }

        // Manually populate branch using raw MongoDB
        if (user.branch) {
            const branchData = await User.db.collection('branches').findOne({ _id: user.branch });
            if (branchData) {
                user.branch = { 
                    _id: branchData._id,
                    name: branchData.name, 
                    code: branchData.code, 
                    status: branchData.status 
                };
            }
        }

        // Check if employee's branch is active
        if (user.role === ROLES.EMPLOYEE && user.branch && user.branch.status !== 'active') {
            return res.status(403).json({
                success: false,
                message: 'Your branch is currently inactive. Please contact administrator.'
            });
        }

        // Attach user to request
        req.user = user;
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid token'
            });
        }
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expired. Please login again.'
            });
        }
        return res.status(500).json({
            success: false,
            message: 'Authentication error'
        });
    }
};

// Admin only middleware
const adminOnly = (req, res, next) => {
    if (req.user.role !== ROLES.ADMIN) {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Admin privileges required.'
        });
    }
    next();
};

// Employee only middleware
const employeeOnly = (req, res, next) => {
    if (req.user.role !== ROLES.EMPLOYEE) {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Employee access only.'
        });
    }
    if (!req.user.branch) {
        return res.status(403).json({
            success: false,
            message: 'You are not assigned to any branch. Please contact administrator.'
        });
    }
    next();
};

// Check specific roles
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Access denied. Required roles: ${roles.join(', ')}`
            });
        }
        next();
    };
};

module.exports = {
    generateToken,
    protect,
    adminOnly,
    employeeOnly,
    authorize
};
