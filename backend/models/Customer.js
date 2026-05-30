const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Customer name is required'],
        trim: true,
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    phone: {
        type: String,
        required: [true, 'Phone number is required'],
        trim: true,
        unique: true,
        index: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true,
        sparse: true,
        match: [/^\S+@\S+\.\S+$/, 'Invalid email']
    },
    address: {
        type: String,
        trim: true
    },
    // Loyalty
    loyaltyPoints: {
        type: Number,
        default: 0,
        min: 0
    },
    tier: {
        type: String,
        enum: ['bronze', 'silver', 'gold', 'platinum'],
        default: 'bronze'
    },
    totalSpent: {
        type: Number,
        default: 0,
        min: 0
    },
    totalPurchases: {
        type: Number,
        default: 0,
        min: 0
    },
    lastPurchaseAt: {
        type: Date
    },
    // Branch where customer was first registered (informational)
    homeBranch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch'
    },
    notes: {
        type: String,
        trim: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

customerSchema.index({ name: 'text', phone: 'text', email: 'text' });

// Recalculate tier based on totalSpent (BDT)
customerSchema.methods.recalculateTier = function() {
    const spent = this.totalSpent || 0;
    if (spent >= 100000) this.tier = 'platinum';
    else if (spent >= 50000) this.tier = 'gold';
    else if (spent >= 20000) this.tier = 'silver';
    else this.tier = 'bronze';
    return this.tier;
};

// Tier-based discount percentages applied at POS (informational helper)
customerSchema.statics.tierDiscount = function(tier) {
    return ({ bronze: 0, silver: 2, gold: 5, platinum: 8 })[tier] || 0;
};

module.exports = mongoose.model('Customer', customerSchema);
