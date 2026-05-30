const mongoose = require('mongoose');
const { OFFER_TYPES, OFFER_SCOPE } = require('../config/constants');

const offerSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Offer name is required'],
        trim: true,
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Description cannot exceed 500 characters']
    },
    code: {
        type: String,
        uppercase: true,
        trim: true,
        unique: true,
        sparse: true
    },
    type: {
        type: String,
        enum: Object.values(OFFER_TYPES),
        required: [true, 'Offer type is required']
    },
    value: {
        type: Number,
        required: [true, 'Offer value is required'],
        min: [0, 'Value cannot be negative']
    },
    maxDiscount: {
        type: Number,
        min: [0, 'Max discount cannot be negative']
    },
    minPurchase: {
        type: Number,
        default: 0,
        min: [0, 'Minimum purchase cannot be negative']
    },
    scope: {
        type: String,
        enum: Object.values(OFFER_SCOPE),
        default: OFFER_SCOPE.GLOBAL
    },
    branches: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch'
    }],
    products: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product'
    }],
    categories: [{
        type: String,
        trim: true
    }],
    image: {
        type: String,
        default: null
    },
    startDate: {
        type: Date,
        required: [true, 'Start date is required']
    },
    endDate: {
        type: Date,
        required: [true, 'End date is required']
    },
    usageLimit: {
        type: Number,
        min: [0, 'Usage limit cannot be negative']
    },
    usedCount: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

// Indexes
offerSchema.index({ code: 1 });
offerSchema.index({ startDate: 1, endDate: 1, isActive: 1 });
offerSchema.index({ branches: 1 });
offerSchema.index({ products: 1 });

// Virtual to check if offer is currently valid
offerSchema.virtual('isValid').get(function() {
    const now = new Date();
    const isInDateRange = this.startDate <= now && this.endDate >= now;
    const hasUsesLeft = !this.usageLimit || this.usedCount < this.usageLimit;
    return this.isActive && isInDateRange && hasUsesLeft;
});

// Method to calculate discount
offerSchema.methods.calculateDiscount = function(amount) {
    if (!this.isValid) return 0;
    if (amount < this.minPurchase) return 0;
    
    let discount = 0;
    
    if (this.type === OFFER_TYPES.PERCENTAGE) {
        discount = (amount * this.value) / 100;
        if (this.maxDiscount && discount > this.maxDiscount) {
            discount = this.maxDiscount;
        }
    } else {
        discount = this.value;
    }
    
    return Math.min(discount, amount);
};

// Static method to find applicable offers
offerSchema.statics.findApplicable = async function(branchId, productIds = [], amount = 0) {
    const now = new Date();
    
    const offers = await this.find({
        isActive: true,
        startDate: { $lte: now },
        endDate: { $gte: now },
        minPurchase: { $lte: amount },
        $and: [
            { $or: [
                { usageLimit: { $exists: false } },
                { $expr: { $lt: ['$usedCount', '$usageLimit'] } }
            ]},
            { $or: [
                { scope: OFFER_SCOPE.GLOBAL },
                { branches: branchId }
            ]},
            { $or: [
                { products: { $size: 0 } },
                { products: { $in: productIds } }
            ]}
        ]
    });
    
    return offers;
};

offerSchema.set('toJSON', { virtuals: true });
offerSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Offer', offerSchema);
