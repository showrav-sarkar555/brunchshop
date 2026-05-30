module.exports = {
    // User Roles
    ROLES: {
        ADMIN: 'admin',
        EMPLOYEE: 'employee'
    },

    // Branch Status
    BRANCH_STATUS: {
        ACTIVE: 'active',
        INACTIVE: 'inactive'
    },

    // Product Status
    PRODUCT_STATUS: {
        ACTIVE: 'active',
        INACTIVE: 'inactive',
        DISCONTINUED: 'discontinued'
    },

    // Defect Status
    DEFECT_STATUS: {
        PENDING: 'pending',
        APPROVED: 'approved',
        REJECTED: 'rejected'
    },

    // Offer Types
    OFFER_TYPES: {
        PERCENTAGE: 'percentage',
        FIXED: 'fixed'
    },

    // Offer Scope
    OFFER_SCOPE: {
        GLOBAL: 'global',
        BRANCH: 'branch'
    },

    // Sale Status
    SALE_STATUS: {
        COMPLETED: 'completed',
        REFUNDED: 'refunded',
        CANCELLED: 'cancelled'
    },

    // Pagination Defaults
    PAGINATION: {
        DEFAULT_PAGE: 1,
        DEFAULT_LIMIT: 10,
        MAX_LIMIT: 100
    }
};
