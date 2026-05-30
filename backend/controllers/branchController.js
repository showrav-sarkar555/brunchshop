const Branch = require('../models/Branch');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');
const { BRANCH_STATUS } = require('../config/constants');

/**
 * @desc    Get all branches
 * @route   GET /api/branches
 * @access  Admin
 */
const getBranches = asyncHandler(async (req, res) => {
    const { status, city, search, page = 1, limit = 10 } = req.query;

    const query = {};

    if (status) query.status = status;
    if (city) query['address.city'] = new RegExp(city, 'i');
    if (search) {
        query.$or = [
            { name: new RegExp(search, 'i') },
            { code: new RegExp(search, 'i') }
        ];
    }

    const branches = await Branch.find(query)
        .populate('manager', 'name email')
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

    // Get employee count for each branch
    const branchesWithCount = await Promise.all(
        branches.map(async (branch) => {
            const employeeCount = await User.countDocuments({ branch: branch._id });
            return { ...branch.toObject(), employeeCount };
        })
    );

    const total = await Branch.countDocuments(query);

    res.status(200).json({
        success: true,
        count: branches.length,
        total,
        pages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        data: branchesWithCount
    });
});

/**
 * @desc    Get single branch
 * @route   GET /api/branches/:id
 * @access  Admin
 */
const getBranch = asyncHandler(async (req, res) => {
    const branch = await Branch.findById(req.params.id)
        .populate('manager', 'name email phone')
        .populate('createdBy', 'name');

    if (!branch) {
        return res.status(404).json({
            success: false,
            message: 'Branch not found'
        });
    }

    const employeeCount = await User.countDocuments({ branch: branch._id });

    res.status(200).json({
        success: true,
        data: { ...branch.toObject(), employeeCount }
    });
});

/**
 * @desc    Create new branch
 * @route   POST /api/branches
 * @access  Admin
 */
const createBranch = asyncHandler(async (req, res) => {
    req.body.createdBy = req.user._id;

    const branch = await Branch.create(req.body);

    res.status(201).json({
        success: true,
        message: 'Branch created successfully',
        data: branch
    });
});

/**
 * @desc    Update branch
 * @route   PUT /api/branches/:id
 * @access  Admin
 */
const updateBranch = asyncHandler(async (req, res) => {
    let branch = await Branch.findById(req.params.id);

    if (!branch) {
        return res.status(404).json({
            success: false,
            message: 'Branch not found'
        });
    }

    branch = await Branch.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        success: true,
        message: 'Branch updated successfully',
        data: branch
    });
});

/**
 * @desc    Delete/Deactivate branch
 * @route   DELETE /api/branches/:id
 * @access  Admin
 */
const deleteBranch = asyncHandler(async (req, res) => {
    const branch = await Branch.findById(req.params.id);

    if (!branch) {
        return res.status(404).json({
            success: false,
            message: 'Branch not found'
        });
    }

    // Check if branch has employees
    const employeeCount = await User.countDocuments({ branch: branch._id });

    if (employeeCount > 0) {
        // Deactivate instead of delete
        branch.status = BRANCH_STATUS.INACTIVE;
        await branch.save();

        return res.status(200).json({
            success: true,
            message: `Branch deactivated. It has ${employeeCount} employees assigned.`,
            data: branch
        });
    }

    await branch.deleteOne();

    res.status(200).json({
        success: true,
        message: 'Branch deleted successfully'
    });
});

/**
 * @desc    Get branch statistics
 * @route   GET /api/branches/:id/stats
 * @access  Admin
 */
const getBranchStats = asyncHandler(async (req, res) => {
    const branchId = req.params.id;

    const [employeeCount, Sale, Inventory, Defect] = await Promise.all([
        User.countDocuments({ branch: branchId }),
        require('../models/Sale'),
        require('../models/Inventory'),
        require('../models/Defect')
    ]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [todaySales, totalInventory, pendingDefects] = await Promise.all([
        Sale.aggregate([
            {
                $match: {
                    branch: require('mongoose').Types.ObjectId(branchId),
                    createdAt: { $gte: today },
                    status: 'completed'
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$grandTotal' },
                    count: { $sum: 1 }
                }
            }
        ]),
        Inventory.aggregate([
            { $match: { branch: require('mongoose').Types.ObjectId(branchId) } },
            {
                $group: {
                    _id: null,
                    totalProducts: { $sum: 1 },
                    totalStock: { $sum: '$quantity' }
                }
            }
        ]),
        Defect.countDocuments({ branch: branchId, status: 'pending' })
    ]);

    res.status(200).json({
        success: true,
        data: {
            employees: employeeCount,
            todaySales: todaySales[0] || { total: 0, count: 0 },
            inventory: totalInventory[0] || { totalProducts: 0, totalStock: 0 },
            pendingDefects
        }
    });
});

module.exports = {
    getBranches,
    getBranch,
    createBranch,
    updateBranch,
    deleteBranch,
    getBranchStats
};
