const mongoose = require('mongoose');

const returnItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        min: 1
    },
    unitPrice: {
        type: Number,
        required: true
    },
    reason: {
        type: String,
        enum: ['defective', 'wrong_item', 'not_satisfied', 'damaged', 'other'],
        required: true
    },
    condition: {
        type: String,
        enum: ['unopened', 'opened_good', 'opened_damaged', 'defective'],
        required: true
    }
});

const returnSchema = new mongoose.Schema({
    returnNumber: {
        type: String,
        unique: true,
        required: true
    },
    originalSale: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Sale',
        required: true
    },
    branch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch',
        required: true
    },
    customer: {
        name: String,
        phone: String,
        email: String
    },
    items: [returnItemSchema],
    type: {
        type: String,
        enum: ['return', 'exchange'],
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'completed'],
        default: 'pending'
    },
    refundAmount: {
        type: Number,
        default: 0
    },
    refundMethod: {
        type: String,
        enum: ['cash', 'card', 'store_credit', 'original_method'],
        default: 'original_method'
    },
    exchangeProducts: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product'
        },
        quantity: Number,
        unitPrice: Number
    }],
    exchangeDifference: {
        type: Number,
        default: 0  // Positive = customer pays, Negative = refund to customer
    },
    notes: {
        type: String,
        maxlength: 500
    },
    processedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    eligibleUntil: {
        type: Date,
        required: true
    },
    isEligible: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    completedAt: {
        type: Date
    }
});

// Generate return number
returnSchema.pre('save', async function(next) {
    if (!this.returnNumber) {
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(now);
        endOfDay.setHours(23, 59, 59, 999);
        const count = await this.constructor.countDocuments({
            createdAt: {
                $gte: startOfDay,
                $lt: endOfDay
            }
        });
        this.returnNumber = `RET-${dateStr}-${String(count + 1).padStart(4, '0')}`;
    }
    next();
});

// Index for faster queries
returnSchema.index({ returnNumber: 1 });
returnSchema.index({ originalSale: 1 });
returnSchema.index({ branch: 1 });
returnSchema.index({ status: 1 });
returnSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Return', returnSchema);
