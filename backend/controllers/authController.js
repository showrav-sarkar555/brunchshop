const User = require('../models/User');
const { generateToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES } = require('../config/constants');

/**
 * @desc    Login user with email and password
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
        res.status(400);
        throw new Error('Please provide email and password');
    }

    // Find user by email
    const user = await User.findOne({ email }).select('+password').lean();

    if (!user) {
        res.status(401);
        throw new Error('Invalid credentials');
    }

    // Check if user is active
    if (!user.isActive) {
        res.status(403);
        throw new Error('Your account is inactive. Please contact the administrator.');
    }

    // Check password - need to use the model method
    const userDoc = await User.findById(user._id).select('+password');
    const isPasswordMatch = await userDoc.comparePassword(password);

    if (!isPasswordMatch) {
        res.status(401);
        throw new Error('Invalid credentials');
    }

    // Update last login
    await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });

    // Manually populate branch using raw MongoDB
    let branchData = null;
    if (user.branch) {
        branchData = await User.db.collection('branches').findOne({ _id: user.branch });
        if (branchData) {
            branchData = { 
                _id: branchData._id,
                name: branchData.name, 
                code: branchData.code, 
                address: branchData.address, 
                status: branchData.status 
            };
        }
    }

    // Generate token
    const token = generateToken(user._id);

    // Clear any old cookies
    res.clearCookie('token');

    // Send response
    res.status(200).json({
        success: true,
        token,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            branch: branchData,
            avatar: user.avatar,
            phone: user.phone
        }
    });
});

/**
 * @desc    Google OAuth callback handler
 * @route   GET /api/auth/google/callback
 * @access  Public
 */
const googleCallback = asyncHandler(async (req, res) => {
    const user = req.user;

    if (!user.isActive) {
        return res.redirect(`${process.env.FRONTEND_URL}/login.html?error=inactive`);
    }

    const token = generateToken(user._id);

    // Redirect with token
    res.redirect(`${process.env.FRONTEND_URL}/auth-callback.html?token=${token}`);
});

/**
 * @desc    Get current logged in user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id)
        .populate('branch', 'name code address status')
        .select('-password');

    res.status(200).json({
        success: true,
        data: user
    });
});

/**
 * @desc    Update user profile
 * @route   PUT /api/auth/profile
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res) => {
    const { name, phone, avatar } = req.body;

    const user = await User.findByIdAndUpdate(
        req.user._id,
        { name, phone, avatar },
        { new: true, runValidators: true }
    ).select('-password');

    res.status(200).json({
        success: true,
        data: user
    });
});

/**
 * @desc    Logout user
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = asyncHandler(async (req, res) => {
    res.cookie('token', 'none', {
        expires: new Date(Date.now() + 10 * 1000),
        httpOnly: true
    });

    res.status(200).json({
        success: true,
        message: 'Logged out successfully'
    });
});

/**
 * @desc    Check if token is valid
 * @route   GET /api/auth/verify
 * @access  Private
 */
const verifyToken = asyncHandler(async (req, res) => {
    res.status(200).json({
        success: true,
        valid: true,
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role,
            branch: req.user.branch
        }
    });
});

/**
 * @desc    Demo login (for testing without Google OAuth)
 * @route   POST /api/auth/demo-login
 * @access  Public
 */
const demoLogin = asyncHandler(async (req, res) => {
    const { role } = req.body;
    const Branch = require('../models/Branch');
    const Product = require('../models/Product');
    const Inventory = require('../models/Inventory');

    // Ensure demo admin exists first
    let adminUser = await User.findOne({ email: 'demo.admin@example.com' });
    if (!adminUser) {
        adminUser = await User.create({
            email: 'demo.admin@example.com',
            name: 'Demo Admin',
            role: ROLES.ADMIN,
            isActive: true,
            password: 'demo123456'
        });
    }

    // Ensure demo branch exists
    let demoBranch = await Branch.findOne({ code: 'DEMO01' });
    if (!demoBranch) {
        demoBranch = await Branch.create({
            name: 'Demo Branch - Downtown',
            code: 'DEMO01',
            address: { 
                street: '123 Main Street',
                city: 'Demo City', 
                state: 'DC',
                zipCode: '12345'
            },
            phone: '555-0100',
            createdBy: adminUser._id
        });

        // Create demo products if they don't exist
        const demoProducts = [
            { name: 'Laptop Pro 15', sku: 'LAP001', category: 'Electronics', price: 1299.99, costPrice: 1000 },
            { name: 'Wireless Mouse', sku: 'MOU001', category: 'Electronics', price: 29.99, costPrice: 15 },
            { name: 'USB-C Cable', sku: 'CAB001', category: 'Accessories', price: 19.99, costPrice: 5 },
            { name: 'Mechanical Keyboard', sku: 'KEY001', category: 'Electronics', price: 149.99, costPrice: 80 },
            { name: 'Monitor Stand', sku: 'STD001', category: 'Accessories', price: 49.99, costPrice: 20 },
            { name: 'Webcam HD', sku: 'CAM001', category: 'Electronics', price: 79.99, costPrice: 40 },
            { name: 'Headphones', sku: 'HDP001', category: 'Electronics', price: 199.99, costPrice: 100 },
            { name: 'Mouse Pad XL', sku: 'PAD001', category: 'Accessories', price: 24.99, costPrice: 8 },
        ];

        for (const prod of demoProducts) {
            let product = await Product.findOne({ sku: prod.sku });
            if (!product) {
                product = await Product.create({
                    ...prod,
                    createdBy: adminUser._id,
                    status: 'active'
                });
            }
            
            // Add inventory for this branch
            const existingInv = await Inventory.findOne({ branch: demoBranch._id, product: product._id });
            if (!existingInv) {
                await Inventory.create({
                    branch: demoBranch._id,
                    product: product._id,
                    quantity: Math.floor(Math.random() * 50) + 10
                });
            }
        }
    }

    let user;
    if (role === ROLES.ADMIN) {
        user = adminUser;
    } else {
        user = await User.findOne({ email: 'demo.employee@example.com' });
        if (!user) {
            user = await User.create({
                email: 'demo.employee@example.com',
                name: 'Demo Employee',
                role: ROLES.EMPLOYEE,
                branch: demoBranch._id,
                isActive: true,
                password: 'demo123456'
            });
        } else if (!user.branch) {
            // If demo employee exists but has no branch, assign the demo branch
            user.branch = demoBranch._id;
            await user.save();
        }
    }

    // Manually populate branch using raw MongoDB
    let branchData = null;
    if (user.branch) {
        const branchRaw = await User.db.collection('branches').findOne({ _id: user.branch });
        if (branchRaw) {
            branchData = { 
                _id: branchRaw._id,
                name: branchRaw.name, 
                code: branchRaw.code, 
                address: branchRaw.address, 
                status: branchRaw.status 
            };
        }
    }

    const token = generateToken(user._id);

    // Clear any old cookies
    res.clearCookie('token');

    res.status(200).json({
        success: true,
        token,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            branch: branchData,
            avatar: user.avatar,
            phone: user.phone
        }
    });
});

module.exports = {
    login,
    googleCallback,
    getMe,
    updateProfile,
    logout,
    verifyToken,
    demoLogin
};
