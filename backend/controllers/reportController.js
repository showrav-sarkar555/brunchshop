const Sale = require('../models/Sale');
const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
const Defect = require('../models/Defect');
const User = require('../models/User');
const Branch = require('../models/Branch');
const mongoose = require('mongoose');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES } = require('../config/constants');

/**
 * @desc    Get dashboard stats
 * @route   GET /api/reports/dashboard
 * @access  Private
 */
const getDashboardStats = asyncHandler(async (req, res) => {
    const branchId = req.user.role === ROLES.ADMIN ? req.query.branchId : req.branchId;
    const branchFilter = branchId ? { branch: new mongoose.Types.ObjectId(branchId) } : {};

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);

    // Parallel queries for performance
    const [
        todaySales,
        monthSales,
        lastMonthSales,
        lowStockCount,
        pendingDefects,
        totalProducts,
        totalBranches,
        totalEmployees
    ] = await Promise.all([
        // Today's sales
        Sale.aggregate([
            {
                $match: {
                    ...branchFilter,
                    createdAt: { $gte: today },
                    status: 'completed'
                }
            },
            {
                $group: {
                    _id: null,
                    revenue: { $sum: '$grandTotal' },
                    count: { $sum: 1 },
                    avgValue: { $avg: '$grandTotal' }
                }
            }
        ]),

        // This month's sales
        Sale.aggregate([
            {
                $match: {
                    ...branchFilter,
                    createdAt: { $gte: thisMonth },
                    status: 'completed'
                }
            },
            {
                $group: {
                    _id: null,
                    revenue: { $sum: '$grandTotal' },
                    count: { $sum: 1 }
                }
            }
        ]),

        // Last month's sales (for comparison)
        Sale.aggregate([
            {
                $match: {
                    ...branchFilter,
                    createdAt: { $gte: lastMonth, $lte: lastMonthEnd },
                    status: 'completed'
                }
            },
            {
                $group: {
                    _id: null,
                    revenue: { $sum: '$grandTotal' },
                    count: { $sum: 1 }
                }
            }
        ]),

        // Low stock count
        Inventory.countDocuments({
            ...branchFilter,
            $expr: { $lte: ['$quantity', { $ifNull: ['$reorderLevel', 10] }] }
        }),

        // Pending defects
        Defect.countDocuments({
            ...branchFilter,
            status: 'pending'
        }),

        // Total active products
        Product.countDocuments({ status: 'active' }),

        // Total active branches (admin only)
        req.user.role === ROLES.ADMIN
            ? Branch.countDocuments({ status: 'active' })
            : Promise.resolve(1),

        // Total active employees
        req.user.role === ROLES.ADMIN
            ? User.countDocuments({ role: ROLES.EMPLOYEE, isActive: true })
            : User.countDocuments({
                branch: branchId,
                role: ROLES.EMPLOYEE,
                isActive: true
            })
    ]);

    // Calculate growth
    const currentRevenue = monthSales[0]?.revenue || 0;
    const previousRevenue = lastMonthSales[0]?.revenue || 0;
    const revenueGrowth = previousRevenue > 0
        ? ((currentRevenue - previousRevenue) / previousRevenue * 100).toFixed(1)
        : 0;

    res.status(200).json({
        success: true,
        data: {
            today: {
                revenue: todaySales[0]?.revenue || 0,
                sales: todaySales[0]?.count || 0,
                avgValue: todaySales[0]?.avgValue || 0
            },
            thisMonth: {
                revenue: currentRevenue,
                sales: monthSales[0]?.count || 0,
                growth: parseFloat(revenueGrowth)
            },
            alerts: {
                lowStock: lowStockCount,
                pendingDefects
            },
            totals: {
                products: totalProducts,
                branches: totalBranches,
                employees: totalEmployees
            }
        }
    });
});

/**
 * @desc    Get sales report
 * @route   GET /api/reports/sales
 * @access  Private
 */
const getSalesReport = asyncHandler(async (req, res) => {
    const {
        branchId,
        startDate,
        endDate,
        groupBy = 'day'
    } = req.query;

    // Build match stage
    const matchStage = { status: 'completed' };

    if (req.user.role === ROLES.EMPLOYEE) {
        matchStage.branch = req.branchId;
    } else if (branchId) {
        matchStage.branch = new mongoose.Types.ObjectId(branchId);
    }

    if (startDate || endDate) {
        matchStage.createdAt = {};
        if (startDate) matchStage.createdAt.$gte = new Date(startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            matchStage.createdAt.$lte = end;
        }
    } else {
        // Default: last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        matchStage.createdAt = { $gte: thirtyDaysAgo };
    }

    // Build group stage based on groupBy
    let dateFormat;
    switch (groupBy) {
        case 'hour':
            dateFormat = { $dateToString: { format: '%Y-%m-%d %H:00', date: '$createdAt' } };
            break;
        case 'week':
            dateFormat = { $dateToString: { format: '%Y-W%V', date: '$createdAt' } };
            break;
        case 'month':
            dateFormat = { $dateToString: { format: '%Y-%m', date: '$createdAt' } };
            break;
        default:
            dateFormat = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };
    }

    const salesData = await Sale.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: dateFormat,
                revenue: { $sum: '$grandTotal' },
                sales: { $sum: 1 },
                items: { $sum: { $size: '$items' } },
                discount: { $sum: '$totalDiscount' },
                avgValue: { $avg: '$grandTotal' }
            }
        },
        { $sort: { _id: 1 } },
        {
            $project: {
                date: '$_id',
                revenue: { $round: ['$revenue', 2] },
                sales: 1,
                items: 1,
                discount: { $round: ['$discount', 2] },
                avgValue: { $round: ['$avgValue', 2] },
                _id: 0
            }
        }
    ]);

    // Summary stats
    const summary = salesData.reduce(
        (acc, day) => ({
            totalRevenue: acc.totalRevenue + day.revenue,
            totalSales: acc.totalSales + day.sales,
            totalItems: acc.totalItems + day.items,
            totalDiscount: acc.totalDiscount + day.discount
        }),
        { totalRevenue: 0, totalSales: 0, totalItems: 0, totalDiscount: 0 }
    );

    res.status(200).json({
        success: true,
        data: {
            summary,
            timeline: salesData
        }
    });
});

/**
 * @desc    Get top selling products
 * @route   GET /api/reports/top-products
 * @access  Private
 */
const getTopProducts = asyncHandler(async (req, res) => {
    const { branchId, startDate, endDate, limit = 10 } = req.query;

    const matchStage = { status: 'completed' };

    if (req.user.role === ROLES.EMPLOYEE) {
        matchStage.branch = req.branchId;
    } else if (branchId) {
        matchStage.branch = new mongoose.Types.ObjectId(branchId);
    }

    if (startDate || endDate) {
        matchStage.createdAt = {};
        if (startDate) matchStage.createdAt.$gte = new Date(startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            matchStage.createdAt.$lte = end;
        }
    }

    const topProducts = await Sale.aggregate([
        { $match: matchStage },
        { $unwind: '$items' },
        {
            $group: {
                _id: '$items.product',
                productName: { $first: '$items.productName' },
                sku: { $first: '$items.sku' },
                totalQuantity: { $sum: '$items.quantity' },
                totalRevenue: { $sum: '$items.subtotal' },
                salesCount: { $sum: 1 }
            }
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: parseInt(limit) },
        {
            $lookup: {
                from: 'products',
                localField: '_id',
                foreignField: '_id',
                as: 'product'
            }
        },
        {
            $project: {
                productId: '$_id',
                productName: 1,
                sku: 1,
                totalQuantity: 1,
                totalRevenue: { $round: ['$totalRevenue', 2] },
                salesCount: 1,
                image: { $arrayElemAt: ['$product.image', 0] },
                category: { $arrayElemAt: ['$product.category', 0] },
                _id: 0
            }
        }
    ]);

    res.status(200).json({
        success: true,
        data: topProducts
    });
});

/**
 * @desc    Get branch-wise sales comparison
 * @route   GET /api/reports/branch-comparison
 * @access  Admin
 */
const getBranchComparison = asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;

    const matchStage = { status: 'completed' };

    if (startDate || endDate) {
        matchStage.createdAt = {};
        if (startDate) matchStage.createdAt.$gte = new Date(startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            matchStage.createdAt.$lte = end;
        }
    }

    const branchSales = await Sale.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: '$branch',
                revenue: { $sum: '$grandTotal' },
                sales: { $sum: 1 },
                avgValue: { $avg: '$grandTotal' }
            }
        },
        {
            $lookup: {
                from: 'branches',
                localField: '_id',
                foreignField: '_id',
                as: 'branch'
            }
        },
        { $unwind: '$branch' },
        {
            $project: {
                branchId: '$_id',
                branchName: '$branch.name',
                branchCode: '$branch.code',
                revenue: { $round: ['$revenue', 2] },
                sales: 1,
                avgValue: { $round: ['$avgValue', 2] },
                _id: 0
            }
        },
        { $sort: { revenue: -1 } }
    ]);

    res.status(200).json({
        success: true,
        data: branchSales
    });
});

/**
 * @desc    Get inventory report
 * @route   GET /api/reports/inventory
 * @access  Private
 */
const getInventoryReport = asyncHandler(async (req, res) => {
    const { branchId, category } = req.query;

    const matchStage = {};

    if (req.user.role === ROLES.EMPLOYEE) {
        matchStage.branch = req.branchId;
    } else if (branchId) {
        matchStage.branch = new mongoose.Types.ObjectId(branchId);
    }

    const pipeline = [
        { $match: matchStage },
        {
            $lookup: {
                from: 'products',
                localField: 'product',
                foreignField: '_id',
                as: 'product'
            }
        },
        { $unwind: '$product' }
    ];

    if (category) {
        pipeline.push({
            $match: { 'product.category': new RegExp(category, 'i') }
        });
    }

    pipeline.push({
        $group: {
            _id: '$product.category',
            totalProducts: { $sum: 1 },
            totalStock: { $sum: '$quantity' },
            totalValue: { $sum: { $multiply: ['$quantity', '$product.price'] } },
            lowStockCount: {
                $sum: {
                    $cond: [
                        { $lte: ['$quantity', { $ifNull: ['$reorderLevel', 10] }] },
                        1,
                        0
                    ]
                }
            }
        }
    });

    pipeline.push({
        $project: {
            category: '$_id',
            totalProducts: 1,
            totalStock: 1,
            totalValue: { $round: ['$totalValue', 2] },
            lowStockCount: 1,
            _id: 0
        }
    });

    pipeline.push({ $sort: { totalValue: -1 } });

    const inventoryData = await Inventory.aggregate(pipeline);

    // Summary
    const summary = inventoryData.reduce(
        (acc, cat) => ({
            totalProducts: acc.totalProducts + cat.totalProducts,
            totalStock: acc.totalStock + cat.totalStock,
            totalValue: acc.totalValue + cat.totalValue,
            lowStockCount: acc.lowStockCount + cat.lowStockCount
        }),
        { totalProducts: 0, totalStock: 0, totalValue: 0, lowStockCount: 0 }
    );

    res.status(200).json({
        success: true,
        data: {
            summary,
            byCategory: inventoryData
        }
    });
});

/**
 * @desc    Get employee performance report
 * @route   GET /api/reports/employee-performance
 * @access  Admin/Manager
 */
const getEmployeePerformance = asyncHandler(async (req, res) => {
    const { branchId, startDate, endDate } = req.query;

    const matchStage = { status: 'completed' };

    if (branchId) {
        matchStage.branch = new mongoose.Types.ObjectId(branchId);
    }

    if (startDate || endDate) {
        matchStage.createdAt = {};
        if (startDate) matchStage.createdAt.$gte = new Date(startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            matchStage.createdAt.$lte = end;
        }
    }

    const performance = await Sale.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: '$employee',
                totalSales: { $sum: 1 },
                totalRevenue: { $sum: '$grandTotal' },
                avgSaleValue: { $avg: '$grandTotal' },
                itemsSold: { $sum: { $size: '$items' } }
            }
        },
        {
            $lookup: {
                from: 'users',
                localField: '_id',
                foreignField: '_id',
                as: 'employee'
            }
        },
        { $unwind: '$employee' },
        {
            $lookup: {
                from: 'branches',
                localField: 'employee.branch',
                foreignField: '_id',
                as: 'branch'
            }
        },
        {
            $project: {
                employeeId: '$_id',
                employeeName: '$employee.name',
                employeeEmail: '$employee.email',
                branchName: { $arrayElemAt: ['$branch.name', 0] },
                totalSales: 1,
                totalRevenue: { $round: ['$totalRevenue', 2] },
                avgSaleValue: { $round: ['$avgSaleValue', 2] },
                itemsSold: 1,
                _id: 0
            }
        },
        { $sort: { totalRevenue: -1 } }
    ]);

    res.status(200).json({
        success: true,
        data: performance
    });
});

module.exports = {
    getDashboardStats,
    getSalesReport,
    getTopProducts,
    getBranchComparison,
    getInventoryReport,
    getEmployeePerformance
};
