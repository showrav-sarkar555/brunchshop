const mongoose = require('mongoose');
const { SALE_STATUS } = require('../config/constants');

const saleItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    productName: {
        type: String,
        required: true
    },
    sku: {
        type: String,
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        min: [1, 'Quantity must be at least 1']
    },
    unitPrice: {
        type: Number,
        required: true,
        min: [0, 'Price cannot be negative']
    },
    discount: {
        type: Number,
        default: 0,
        min: [0, 'Discount cannot be negative']
    },
    discountType: {
        type: String,
        enum: ['percentage', 'fixed'],
        default: 'fixed'
    },
    appliedOffer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Offer'
    },
    subtotal: {
        type: Number,
        required: true
    }
}, { _id: false });

const saleSchema = new mongoose.Schema({
    invoiceNumber: {
        type: String,
        required: true,
        unique: true
    },
    branch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch',
        required: [true, 'Branch is required']
    },
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Employee is required']
    },
    items: [saleItemSchema],
    subtotal: {
        type: Number,
        required: true,
        min: [0, 'Subtotal cannot be negative']
    },
    taxRate: {
        type: Number,
        default: 0,
        min: [0, 'Tax rate cannot be negative']
    },
    taxAmount: {
        type: Number,
        default: 0,
        min: [0, 'Tax amount cannot be negative']
    },
    totalDiscount: {
        type: Number,
        default: 0,
        min: [0, 'Discount cannot be negative']
    },
    grandTotal: {
        type: Number,
        required: true,
        min: [0, 'Grand total cannot be negative']
    },
    paymentMethod: {
        type: String,
        enum: ['cash', 'card', 'mobile', 'mobile_bkash', 'mobile_rocket', 'mobile_nagad', 'other'],
        default: 'cash'
    },
    paymentStatus: {
        type: String,
        enum: ['paid', 'pending', 'partial', 'refunded'],
        default: 'paid'
    },
    amountPaid: {
        type: Number,
        default: 0
    },
    changeGiven: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: Object.values(SALE_STATUS),
        default: SALE_STATUS.COMPLETED
    },
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer'
    },
    customerName: {
        type: String,
        trim: true
    },
    customerPhone: {
        type: String,
        trim: true
    },
    loyaltyPointsEarned: {
        type: Number,
        default: 0,
        min: 0
    },
    loyaltyPointsRedeemed: {
        type: Number,
        default: 0,
        min: 0
    },
    loyaltyDiscount: {
        type: Number,
        default: 0,
        min: 0
    },
    notes: {
        type: String,
        trim: true
    },
    refundReason: {
        type: String,
        trim: true
    },
    refundedAt: {
        type: Date
    },
    refundedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

// Indexes for efficient queries
saleSchema.index({ branch: 1, createdAt: -1 });
saleSchema.index({ employee: 1, createdAt: -1 });
saleSchema.index({ invoiceNumber: 1 });
saleSchema.index({ createdAt: -1 });
saleSchema.index({ status: 1 });
saleSchema.index({ 'items.product': 1 });

// Generate invoice number before saving
saleSchema.pre('save', async function(next) {
    if (this.isNew && !this.invoiceNumber) {
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(now);
        endOfDay.setHours(23, 59, 59, 999);
        const count = await mongoose.model('Sale').countDocuments({
            createdAt: {
                $gte: startOfDay,
                $lt: endOfDay
            }
        });
        this.invoiceNumber = `INV-${dateStr}-${String(count + 1).padStart(5, '0')}`;
    }
    next();
});

// Static method to get daily sales summary
saleSchema.statics.getDailySummary = async function(branchId, date = new Date()) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    
    const matchStage = {
        createdAt: { $gte: startOfDay, $lte: endOfDay },
        status: SALE_STATUS.COMPLETED
    };
    
    if (branchId) {
        matchStage.branch = new mongoose.Types.ObjectId(branchId);
    }
    
    const result = await this.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: null,
                totalSales: { $sum: 1 },
                totalRevenue: { $sum: '$grandTotal' },
                totalDiscount: { $sum: '$totalDiscount' },
                totalTax: { $sum: '$taxAmount' },
                avgSaleValue: { $avg: '$grandTotal' }
            }
        }
    ]);
    
    return result[0] || {
        totalSales: 0,
        totalRevenue: 0,
        totalDiscount: 0,
        totalTax: 0,
        avgSaleValue: 0
    };
};

saleSchema.set('toJSON', { virtuals: true });
saleSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Sale', saleSchema);
