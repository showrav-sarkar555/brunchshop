const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    branch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch'
    },
    action: {
        type: String,
        required: true,
        enum: [
            'LOGIN', 'LOGOUT',
            'CREATE_BRANCH', 'UPDATE_BRANCH', 'DELETE_BRANCH',
            'CREATE_PRODUCT', 'UPDATE_PRODUCT', 'DELETE_PRODUCT',
            'UPDATE_INVENTORY', 'STOCK_ADJUSTMENT', 'INVENTORY_ADJUST',
            'CREATE_SALE', 'REFUND_SALE',
            'CREATE_EMPLOYEE', 'UPDATE_EMPLOYEE', 'DELETE_EMPLOYEE',
            'CREATE_OFFER', 'UPDATE_OFFER', 'DELETE_OFFER',
            'REPORT_DEFECT', 'APPROVE_DEFECT', 'REJECT_DEFECT'
        ]
    },
    entityType: {
        type: String,
        enum: ['Branch', 'Product', 'Inventory', 'Sale', 'User', 'Offer', 'Defect']
    },
    entityId: {
        type: mongoose.Schema.Types.ObjectId
    },
    details: {
        type: mongoose.Schema.Types.Mixed
    },
    ipAddress: {
        type: String
    },
    userAgent: {
        type: String
    }
}, {
    timestamps: true
});

// Indexes
activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ branch: 1, createdAt: -1 });
activityLogSchema.index({ action: 1, createdAt: -1 });
activityLogSchema.index({ entityType: 1, entityId: 1 });

// TTL index to auto-delete logs older than 90 days
activityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

// Static method to log activity
activityLogSchema.statics.log = async function(data) {
    try {
        await this.create(data);
    } catch (error) {
        console.error('Failed to log activity:', error);
    }
};

module.exports = mongoose.model('ActivityLog', activityLogSchema);
