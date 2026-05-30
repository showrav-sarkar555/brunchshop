const User = require('../models/User');
const Branch = require('../models/Branch');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES } = require('../config/constants');

/**
 * @desc    Get all employees
 * @route   GET /api/employees
 * @access  Admin
 */
const getEmployees = asyncHandler(async (req, res) => {
    const { branchId, isActive, search, page = 1, limit = 20 } = req.query;

    const query = { role: ROLES.EMPLOYEE };

    if (branchId) query.branch = branchId;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (search) {
        query.$or = [
            { name: new RegExp(search, 'i') },
            { email: new RegExp(search, 'i') }
        ];
    }

    const employees = await User.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit))
        .lean();

    // Manually populate branches using raw MongoDB
    const branchIds = [...new Set(employees.map(e => e.branch).filter(Boolean))];
    const branchesRaw = await User.db.collection('branches').find({ 
        _id: { $in: branchIds } 
    }).toArray();
    
    const branchMap = {};
    branchesRaw.forEach(b => {
        branchMap[b._id.toString()] = { name: b.name, code: b.code, status: b.status };
    });

    // Attach branch data
    employees.forEach(emp => {
        if (emp.branch) {
            emp.branch = branchMap[emp.branch.toString()] || null;
        }
    });

    const total = await User.countDocuments(query);

    res.status(200).json({
        success: true,
        count: employees.length,
        total,
        pages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        data: employees
    });
});

/**
 * @desc    Get single employee
 * @route   GET /api/employees/:id
 * @access  Admin
 */
const getEmployee = asyncHandler(async (req, res) => {
    const employee = await User.findById(req.params.id)
        .populate('branch', 'name code address status')
        .populate('createdBy', 'name')
        .select('-password');

    if (!employee) {
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    if (employee.role !== ROLES.EMPLOYEE) {
        return res.status(400).json({
            success: false,
            message: 'User is not an employee'
        });
    }

    res.status(200).json({
        success: true,
        data: employee
    });
});

/**
 * @desc    Create new employee
 * @route   POST /api/employees
 * @access  Admin
 */
const createEmployee = asyncHandler(async (req, res) => {
    const { email, name, branchId, phone, password } = req.body;

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return res.status(400).json({
            success: false,
            message: 'Email already registered'
        });
    }

    // Validate branch exists
    if (branchId) {
        const branch = await Branch.findById(branchId);
        if (!branch) {
            return res.status(404).json({
                success: false,
                message: 'Branch not found'
            });
        }
    }

    const employee = await User.create({
        email,
        name,
        phone,
        password: password || 'changeme123', // Default password
        role: ROLES.EMPLOYEE,
        branch: branchId,
        isActive: true,
        createdBy: req.user._id
    });

    // Remove password from response
    employee.password = undefined;

    res.status(201).json({
        success: true,
        message: 'Employee created successfully',
        data: employee
    });
});

/**
 * @desc    Update employee
 * @route   PUT /api/employees/:id
 * @access  Admin
 */
const updateEmployee = asyncHandler(async (req, res) => {
    const { name, phone, branchId, isActive } = req.body;

    console.log('Update employee request:', { id: req.params.id, body: req.body });

    let employee = await User.findById(req.params.id);
    console.log('Employee found:', employee ? 'YES' : 'NO');

    if (!employee) {
        console.log('Employee not found, returning 404');
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    console.log('Employee role:', employee.role);
    if (employee.role !== ROLES.EMPLOYEE) {
        console.log('Not an employee, returning 400');
        return res.status(400).json({
            success: false,
            message: 'Cannot modify non-employee users here'
        });
    }

    // Prepare update data
    const updateData = { name, phone, isActive };
    console.log('Initial update data:', updateData);
    
    // Handle branch assignment
    if (branchId !== undefined) {
        console.log('Branch ID provided:', branchId);
        if (branchId === '' || branchId === null) {
            updateData.branch = null;
            console.log('Setting branch to null');
        } else {
            // Skip validation for now - just assign the branch
            // TODO: Fix branch validation issue
            updateData.branch = branchId;
            console.log('Branch set to:', branchId);
        }
    }

    console.log('Final update data:', updateData);
    console.log('Updating employee...');
    
    employee = await User.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
    )
        .select('-password')
        .lean();

    // Manually populate branch using raw MongoDB
    if (employee.branch) {
        const branchData = await User.db.collection('branches').findOne({ _id: employee.branch });
        if (branchData) {
            employee.branch = { name: branchData.name, code: branchData.code };
        }
    }

    console.log('Employee updated:', { id: employee._id, branch: employee.branch });

    res.status(200).json({
        success: true,
        message: 'Employee updated successfully',
        data: employee
    });
});

/**
 * @desc    Delete/Deactivate employee
 * @route   DELETE /api/employees/:id
 * @access  Admin
 */
const deleteEmployee = asyncHandler(async (req, res) => {
    const employee = await User.findById(req.params.id);

    if (!employee) {
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    if (employee.role !== ROLES.EMPLOYEE) {
        return res.status(400).json({
            success: false,
            message: 'Cannot delete non-employee users here'
        });
    }

    // Check if employee has sales records
    const Sale = require('../models/Sale');
    const hasSales = await Sale.findOne({ employee: employee._id });

    if (hasSales) {
        // Deactivate instead of delete
        employee.isActive = false;
        await employee.save();

        return res.status(200).json({
            success: true,
            message: 'Employee deactivated (has sales history)',
            data: employee
        });
    }

    await employee.deleteOne();

    res.status(200).json({
        success: true,
        message: 'Employee deleted successfully'
    });
});

/**
 * @desc    Reset employee password
 * @route   POST /api/employees/:id/reset-password
 * @access  Admin
 */
const resetPassword = asyncHandler(async (req, res) => {
    const { newPassword } = req.body;

    const employee = await User.findById(req.params.id).select('+password');

    if (!employee) {
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    employee.password = newPassword || 'changeme123';
    await employee.save();

    res.status(200).json({
        success: true,
        message: 'Password reset successfully'
    });
});

/**
 * @desc    Toggle employee active status
 * @route   PATCH /api/employees/:id/toggle-status
 * @access  Admin
 */
const toggleStatus = asyncHandler(async (req, res) => {
    const employee = await User.findById(req.params.id);

    if (!employee) {
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    employee.isActive = !employee.isActive;
    await employee.save();

    res.status(200).json({
        success: true,
        message: `Employee ${employee.isActive ? 'activated' : 'deactivated'} successfully`,
        data: { isActive: employee.isActive }
    });
});

/**
 * @desc    Get employees by branch
 * @route   GET /api/employees/branch/:branchId
 * @access  Admin
 */
const getEmployeesByBranch = asyncHandler(async (req, res) => {
    const employees = await User.find({
        branch: req.params.branchId,
        role: ROLES.EMPLOYEE
    })
        .select('name email phone isActive lastLogin')
        .sort({ name: 1 });

    res.status(200).json({
        success: true,
        count: employees.length,
        data: employees
    });
});

module.exports = {
    getEmployees,
    getEmployee,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    resetPassword,
    toggleStatus,
    getEmployeesByBranch
};
