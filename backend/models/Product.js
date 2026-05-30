const mongoose = require('mongoose');
const { PRODUCT_STATUS } = require('../config/constants');

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true,
        maxlength: [200, 'Product name cannot exceed 200 characters']
    },
    sku: {
        type: String,
        required: [true, 'SKU is required'],
        unique: true,
        uppercase: true,
        trim: true
    },
    description: {
        type: String,
        trim: true,
        maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        trim: true
    },
    subcategory: {
        type: String,
        trim: true
    },
    brand: {
        type: String,
        trim: true
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: [0, 'Price cannot be negative']
    },
    costPrice: {
        type: Number,
        min: [0, 'Cost price cannot be negative'],
        default: 0
    },
    unit: {
        type: String,
        default: 'piece',
        trim: true
    },
    barcode: {
        type: String,
        unique: true,
        sparse: true,
        trim: true
    },
    image: {
        type: String,
        default: null
    },
    images: [{
        type: String
    }],
    status: {
        type: String,
        enum: Object.values(PRODUCT_STATUS),
        default: PRODUCT_STATUS.ACTIVE
    },
    reorderLevel: {
        type: Number,
        default: 10,
        min: [0, 'Reorder level cannot be negative']
    },
    tags: [{
        type: String,
        trim: true
    }],
    specifications: {
        type: Map,
        of: String
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

// Indexes for faster queries
productSchema.index({ sku: 1 });
productSchema.index({ name: 'text', description: 'text', category: 'text' });
productSchema.index({ category: 1, status: 1 });
productSchema.index({ barcode: 1 });
productSchema.index({ price: 1 });

// Virtual for profit margin
productSchema.virtual('profitMargin').get(function() {
    if (this.costPrice && this.costPrice > 0) {
        return ((this.price - this.costPrice) / this.costPrice * 100).toFixed(2);
    }
    return null;
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);
