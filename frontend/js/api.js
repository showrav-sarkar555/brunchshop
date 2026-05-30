// API Helper Functions

const api = {
    // Auth
    auth: {
        me: () => apiRequest('/auth/me'),
        logout: () => apiRequest('/auth/logout', { method: 'POST' }),
        verify: () => apiRequest('/auth/verify'),
        login: (email, password) => apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        }),
        updateProfile: (data) => apiRequest('/auth/profile', {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        demoLogin: (role) => apiRequest('/auth/demo-login', {
            method: 'POST',
            body: JSON.stringify({ role })
        })
    },

    // Branches
    branches: {
        getAll: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/branches${query ? '?' + query : ''}`);
        },
        getOne: (id) => apiRequest(`/branches/${id}`),
        create: (data) => apiRequest('/branches', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        update: (id, data) => apiRequest(`/branches/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        delete: (id) => apiRequest(`/branches/${id}`, { method: 'DELETE' }),
        getStats: (id) => apiRequest(`/branches/${id}/stats`)
    },

    // Products
    products: {
        getAll: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/products${query ? '?' + query : ''}`);
        },
        getOne: (id) => apiRequest(`/products/${id}`),
        create: (data) => apiRequest('/products', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        update: (id, data) => apiRequest(`/products/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        delete: (id) => apiRequest(`/products/${id}`, { method: 'DELETE' }),
        getCategories: () => apiRequest('/products/categories'),
        getByBarcode: (barcode) => apiRequest(`/products/barcode/${barcode}`)
    },

    // Inventory
    inventory: {
        getAll: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/inventory${query ? '?' + query : ''}`);
        },
        getByBranch: (branchId) => apiRequest(`/inventory?branchId=${branchId}&limit=1000`),
        getOne: (id) => apiRequest(`/inventory/${id}`),
        set: (data) => apiRequest('/inventory', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        adjust: (data) => apiRequest('/inventory/adjust', {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        adjustStock: (id, data) => apiRequest(`/inventory/${id}/adjust`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        bulkSet: (data) => apiRequest('/inventory/bulk', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        getLowStock: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/inventory/low-stock${query ? '?' + query : ''}`);
        }
    },

    // Sales
    sales: {
        getAll: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/sales${query ? '?' + query : ''}`);
        },
        getOne: (id) => apiRequest(`/sales/${id}`),
        create: (data) => apiRequest('/sales', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        refund: (id, data) => apiRequest(`/sales/${id}/refund`, {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        updatePaymentStatus: (id, status) => apiRequest(`/sales/${id}/payment-status`, {
            method: 'PATCH',
            body: JSON.stringify({ paymentStatus: status })
        }),
        getTodaySummary: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/sales/today-summary${query ? '?' + query : ''}`);
        },
        getByInvoice: (invoiceNumber) => apiRequest(`/sales/invoice/${invoiceNumber}`)
    },

    // Employees
    employees: {
        getAll: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/employees${query ? '?' + query : ''}`);
        },
        getOne: (id) => apiRequest(`/employees/${id}`),
        create: (data) => apiRequest('/employees', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        update: (id, data) => apiRequest(`/employees/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        delete: (id) => apiRequest(`/employees/${id}`, { method: 'DELETE' }),
        resetPassword: (id, data) => apiRequest(`/employees/${id}/reset-password`, {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        toggleStatus: (id) => apiRequest(`/employees/${id}/toggle-status`, {
            method: 'PATCH'
        }),
        getByBranch: (branchId) => apiRequest(`/employees/branch/${branchId}`)
    },

    // Offers
    offers: {
        getAll: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/offers${query ? '?' + query : ''}`);
        },
        getOne: (id) => apiRequest(`/offers/${id}`),
        create: (data) => apiRequest('/offers', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        update: (id, data) => apiRequest(`/offers/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        delete: (id) => apiRequest(`/offers/${id}`, { method: 'DELETE' }),
        validate: (data) => apiRequest('/offers/validate', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        toggle: (id) => apiRequest(`/offers/${id}/toggle`, { method: 'PATCH' }),
        getApplicable: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/offers/applicable${query ? '?' + query : ''}`);
        },
        getActive: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/offers/active${query ? '?' + query : ''}`);
        }
    },

    // Defects
    defects: {
        getAll: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/defects${query ? '?' + query : ''}`);
        },
        getOne: (id) => apiRequest(`/defects/${id}`),
        create: (data) => apiRequest('/defects', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        approve: (id, data) => apiRequest(`/defects/${id}/approve`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        reject: (id, data) => apiRequest(`/defects/${id}/reject`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        getPendingCount: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/defects/pending-count${query ? '?' + query : ''}`);
        },
        getMyReports: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/defects/my-reports${query ? '?' + query : ''}`);
        }
    },

    // Reports
    reports: {
        getDashboard: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/reports/dashboard${query ? '?' + query : ''}`);
        },
        getSales: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/reports/sales${query ? '?' + query : ''}`);
        },
        getTopProducts: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/reports/top-products${query ? '?' + query : ''}`);
        },
        getBranchComparison: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/reports/branch-comparison${query ? '?' + query : ''}`);
        },
        getInventory: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/reports/inventory${query ? '?' + query : ''}`);
        },
        getEmployeePerformance: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/reports/employee-performance${query ? '?' + query : ''}`);
        }
    },

    // Returns & Exchanges
    returns: {
        getAll: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/returns${query ? '?' + query : ''}`);
        },
        getOne: (id) => apiRequest(`/returns/${id}`),
        create: (data) => apiRequest('/returns', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        process: (id, data) => apiRequest(`/returns/${id}/process`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        searchSale: (invoiceNumber) => apiRequest(`/returns/search-sale?invoiceNumber=${invoiceNumber}`),
        checkEligibility: (saleId) => apiRequest(`/returns/check-eligibility/${saleId}`),
        getStats: () => apiRequest('/returns/stats')
    },

    // Customers
    customers: {
        getAll: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/customers${query ? '?' + query : ''}`);
        },
        getOne: (id) => apiRequest(`/customers/${id}`),
        create: (data) => apiRequest('/customers', {
            method: 'POST', body: JSON.stringify(data)
        }),
        update: (id, data) => apiRequest(`/customers/${id}`, {
            method: 'PUT', body: JSON.stringify(data)
        }),
        delete: (id) => apiRequest(`/customers/${id}`, { method: 'DELETE' }),
        adjustPoints: (id, data) => apiRequest(`/customers/${id}/adjust-points`, {
            method: 'POST', body: JSON.stringify(data)
        }),
        getStats: () => apiRequest('/customers/stats/summary'),
        search: (q) => apiRequest(`/customers?search=${encodeURIComponent(q)}&limit=10`)
    },

    // Stock Transfers
    stockTransfers: {
        getAll: (params = {}) => {
            const query = new URLSearchParams(params).toString();
            return apiRequest(`/stock-transfers${query ? '?' + query : ''}`);
        },
        getOne: (id) => apiRequest(`/stock-transfers/${id}`),
        create: (data) => apiRequest('/stock-transfers', {
            method: 'POST', body: JSON.stringify(data)
        }),
        complete: (id) => apiRequest(`/stock-transfers/${id}/complete`, { method: 'POST' }),
        cancel: (id, data) => apiRequest(`/stock-transfers/${id}/cancel`, {
            method: 'POST', body: JSON.stringify(data || {})
        })
    }
};