const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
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
        required: true,
        default: 0,
        min: [0, 'Quantity cannot be negative']
    },
    reservedQuantity: {
        type: Number,
        default: 0,
        min: [0, 'Reserved quantity cannot be negative']
    },
    reorderLevel: {
        type: Number,
        min: [0, 'Reorder level cannot be negative']
    },
    maxStock: {
        type: Number,
        min: [0, 'Max stock cannot be negative']
    },
    lastRestocked: {
        type: Date,
        default: null
    },
    lastSold: {
        type: Date,
        default: null
    },
    location: {
        aisle: String,
        shelf: String,
        bin: String
    }
}, {
    timestamps: true
});

// Compound unique index - one inventory record per product per branch
inventorySchema.index({ branch: 1, product: 1 }, { unique: true });
inventorySchema.index({ branch: 1, quantity: 1 });
inventorySchema.index({ product: 1 });

// Virtual for available quantity
inventorySchema.virtual('availableQuantity').get(function() {
    return this.quantity - (this.reservedQuantity || 0);
});

// Virtual to check if low stock
inventorySchema.virtual('isLowStock').get(function() {
    const threshold = this.reorderLevel || 10;
    return this.quantity <= threshold;
});

// Static method to update stock (with transaction support)
inventorySchema.statics.updateStock = async function(branchId, productId, quantityChange, session = null) {
    const options = session ? { session } : {};
    
    const inventory = await this.findOne({ branch: branchId, product: productId }, null, options);
    
    if (!inventory) {
        throw new Error('Inventory record not found');
    }
    
    const newQuantity = inventory.quantity + quantityChange;
    
    if (newQuantity < 0) {
        throw new Error('Insufficient stock');
    }
    
    inventory.quantity = newQuantity;
    
    if (quantityChange < 0) {
        inventory.lastSold = new Date();
    } else if (quantityChange > 0) {
        inventory.lastRestocked = new Date();
    }
    
    await inventory.save(options);
    return inventory;
};

// Static method to check stock availability
inventorySchema.statics.checkAvailability = async function(branchId, items) {
    const results = [];
    
    for (const item of items) {
        const inventory = await this.findOne({
            branch: branchId,
            product: item.productId
        }).populate('product', 'name sku');
        
        if (!inventory) {
            results.push({
                productId: item.productId,
                available: false,
                reason: 'Product not available at this branch'
            });
        } else if (inventory.availableQuantity < item.quantity) {
            results.push({
                productId: item.productId,
                productName: inventory.product?.name,
                available: false,
                requested: item.quantity,
                inStock: inventory.availableQuantity,
                reason: 'Insufficient stock'
            });
        } else {
            results.push({
                productId: item.productId,
                productName: inventory.product?.name,
                available: true,
                inStock: inventory.availableQuantity
            });
        }
    }
    
    return results;
};

inventorySchema.set('toJSON', { virtuals: true });
inventorySchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Inventory', inventorySchema);
