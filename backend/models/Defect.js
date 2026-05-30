const mongoose = require('mongoose');
const { DEFECT_STATUS } = require('../config/constants');

const defectSchema = new mongoose.Schema({
    branch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch',
        required: [true, 'Branch is required']
    },
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: [true, 'Product is required']
    },
    quantity: {
        type: Number,
        required: [true, 'Quantity is required'],
        min: [1, 'Quantity must be at least 1']
    },
    reason: {
        type: String,
        required: [true, 'Reason is required'],
        trim: true,
        maxlength: [1000, 'Reason cannot exceed 1000 characters']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    images: [{
        type: String
    }],
    status: {
        type: String,
        enum: Object.values(DEFECT_STATUS),
        default: DEFECT_STATUS.PENDING
    },
    reportedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Reporter is required']
    },
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    reviewedAt: {
        type: Date
    },
    reviewNotes: {
        type: String,
        trim: true
    },
    inventoryAdjusted: {
        type: Boolean,
        default: false
    },
    lossValue: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Indexes
defectSchema.index({ branch: 1, status: 1 });
defectSchema.index({ product: 1 });
defectSchema.index({ reportedBy: 1 });
defectSchema.index({ status: 1, createdAt: -1 });

// Pre-save hook to calculate loss value
defectSchema.pre('save', async function(next) {
    // Calculate loss value if not already set and product is available
    if (this.isNew || this.isModified('quantity') || this.isModified('product')) {
        if (!this.lossValue || this.lossValue === 0) {
            const Product = mongoose.model('Product');
            const product = await Product.findById(this.product);
            if (product && product.costPrice) {
                this.lossValue = this.quantity * product.costPrice;
            }
        }
    }
    next();
});

// Post-save hook to adjust inventory when approved
defectSchema.post('save', async function(doc) {
    if (doc.status === DEFECT_STATUS.APPROVED && !doc.inventoryAdjusted) {
        try {
            const Inventory = mongoose.model('Inventory');
            await Inventory.updateStock(doc.branch, doc.product, -doc.quantity);
            // Use updateOne to avoid re-triggering post-save hook
            await mongoose.model('Defect').updateOne(
                { _id: doc._id },
                { $set: { inventoryAdjusted: true } }
            );
        } catch (error) {
            console.error('Failed to adjust inventory for defect:', error);
        }
    }
});

defectSchema.set('toJSON', { virtuals: true });
defectSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Defect', defectSchema);
