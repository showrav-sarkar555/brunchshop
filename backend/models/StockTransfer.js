const mongoose = require('mongoose');

const transferItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    productName: { type: String, required: true },
    sku: { type: String, required: true },
    quantity: {
        type: Number,
        required: true,
        min: [1, 'Quantity must be at least 1']
    }
}, { _id: false });

const stockTransferSchema = new mongoose.Schema({
    transferNumber: {
        type: String,
        unique: true,
        index: true
    },
    fromBranch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch',
        required: [true, 'Source branch is required']
    },
    toBranch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch',
        required: [true, 'Destination branch is required']
    },
    items: {
        type: [transferItemSchema],
        validate: v => Array.isArray(v) && v.length > 0
    },
    status: {
        type: String,
        enum: ['pending', 'in_transit', 'completed', 'cancelled'],
        default: 'pending',
        index: true
    },
    notes: { type: String, trim: true },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    completedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    dispatchedAt: Date,
    completedAt: Date,
    cancelledAt: Date,
    cancellationReason: String
}, { timestamps: true });

// Generate transfer number on create
stockTransferSchema.pre('save', async function(next) {
    if (this.isNew && !this.transferNumber) {
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
        const startOfDay = new Date(now); startOfDay.setHours(0,0,0,0);
        const endOfDay = new Date(now); endOfDay.setHours(23,59,59,999);
        const count = await mongoose.model('StockTransfer').countDocuments({
            createdAt: { $gte: startOfDay, $lt: endOfDay }
        });
        this.transferNumber = `TRF-${dateStr}-${String(count + 1).padStart(4, '0')}`;
    }
    next();
});

stockTransferSchema.index({ fromBranch: 1, status: 1 });
stockTransferSchema.index({ toBranch: 1, status: 1 });
stockTransferSchema.index({ createdAt: -1 });

module.exports = mongoose.model('StockTransfer', stockTransferSchema);
