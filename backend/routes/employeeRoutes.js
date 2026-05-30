const express = require('express');
const router = express.Router();

const {
    getEmployees,
    getEmployee,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    resetPassword,
    toggleStatus,
    getEmployeesByBranch
} = require('../controllers/employeeController');

const { protect, adminOnly } = require('../middleware/auth');

// All routes require authentication and admin access
router.use(protect);
router.use(adminOnly);

// Debug middleware
router.use((req, res, next) => {
    console.log('Employee route hit:', req.method, req.path, 'User:', req.user?.email, 'Role:', req.user?.role);
    next();
});

router.route('/')
    .get(getEmployees)
    .post(createEmployee);

router.get('/branch/:branchId', getEmployeesByBranch);

router.route('/:id')
    .get(getEmployee)
    .put(updateEmployee)
    .delete(deleteEmployee);

router.post('/:id/reset-password', resetPassword);
router.patch('/:id/toggle-status', toggleStatus);

module.exports = router;
