const mongoose = require('mongoose');
const { BRANCH_STATUS } = require('../config/constants');

const branchSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Branch name is required'],
        trim: true,
        maxlength: [100, 'Branch name cannot exceed 100 characters']
    },
    code: {
        type: String,
        required: [true, 'Branch code is required'],
        unique: true,
        uppercase: true,
        trim: true,
        maxlength: [10, 'Branch code cannot exceed 10 characters']
    },
    address: {
        street: { type: String, trim: true },
        city: { type: String, required: true, trim: true },
        state: { type: String, trim: true },
        zipCode: { type: String, trim: true },
        country: { type: String, default: 'USA', trim: true }
    },
    phone: {
        type: String,
        trim: true
    },
    email: {
        type: String,
        lowercase: true,
        trim: true
    },
    manager: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    status: {
        type: String,
        enum: Object.values(BRANCH_STATUS),
        default: BRANCH_STATUS.ACTIVE
    },
    openingHours: {
        monday: { open: String, close: String },
        tuesday: { open: String, close: String },
        wednesday: { open: String, close: String },
        thursday: { open: String, close: String },
        friday: { open: String, close: String },
        saturday: { open: String, close: String },
        sunday: { open: String, close: String }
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
branchSchema.index({ code: 1 });
branchSchema.index({ status: 1 });
branchSchema.index({ 'address.city': 1 });

// Virtual to get employee count (populated separately)
branchSchema.virtual('employees', {
    ref: 'User',
    localField: '_id',
    foreignField: 'branch',
    count: true
});

branchSchema.set('toJSON', { virtuals: true });
branchSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Branch', branchSchema);
