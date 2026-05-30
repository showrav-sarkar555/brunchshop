// API Configuration
// Automatically detect environment
const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3000/api'  // Development
    : `${window.location.origin}/api`;  // Production (assuming same domain deployment)

// Helper function to get auth headers
function getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
    };
}

// Check if user is authenticated
function isAuthenticated() {
    return !!localStorage.getItem('token');
}

// Get current user (with error handling)
function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    if (!userStr) return null;
    try {
        return JSON.parse(userStr);
    } catch (e) {
        console.error('Error parsing user data:', e);
        return null;
    }
}

// Safe display name (falls back to email/role/"User")
function getUserDisplayName(user) {
    if (!user) return 'User';
    return user.name || user.displayName || user.email || (user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'User');
}

// Safe first initial for avatar
function getUserInitial(user) {
    const name = getUserDisplayName(user);
    return (name && name.length) ? name.charAt(0).toUpperCase() : 'U';
}

// Logout function (basic - auth.js has extended version with API call)
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('theme'); // Clear theme preference on logout
    window.location.href = '/login.html';
}

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-BD', {
        style: 'currency',
        currency: 'BDT'
    }).format(amount);
}

// Format date
function formatDate(date) {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Format date time
function formatDateTime(date) {
    return new Date(date).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Show toast notification
function showToast(message, type = 'info') {
    // Remove existing toasts
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;

    // Add toast styles if not exists (theme-aware via CSS variables)
    if (!document.querySelector('#toast-styles')) {
        const style = document.createElement('style');
        style.id = 'toast-styles';
        style.textContent = `
            .toast {
                position: fixed;
                bottom: 24px;
                right: 24px;
                padding: 0.875rem 1.25rem;
                border-radius: 12px;
                display: flex;
                align-items: center;
                gap: 0.75rem;
                font-weight: 500;
                font-size: 0.875rem;
                background: var(--bg-card, #ffffff);
                color: var(--text-primary, #111);
                border: 1px solid var(--border-color, #e0e0e0);
                border-left: 4px solid var(--primary, #00bcd4);
                box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
                animation: toastIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                z-index: 9999;
                max-width: 380px;
            }
            .toast i { font-size: 1.125rem; flex-shrink: 0; }
            .toast-success { border-left-color: #00bcd4; }
            .toast-success i { color: #00bcd4; }
            .toast-error   { border-left-color: #f44336; }
            .toast-error i { color: #f44336; }
            .toast-info    { border-left-color: #00bcd4; }
            .toast-info i  { color: #00bcd4; }
            .toast-warning { border-left-color: #ff9800; }
            .toast-warning i { color: #ff9800; }
            @keyframes toastIn {
                from { transform: translateX(120%); opacity: 0; }
                to   { transform: translateX(0); opacity: 1; }
            }
            @media (prefers-reduced-motion: reduce) {
                .toast { animation: none; }
            }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toastIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// API helper function
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const defaultOptions = {
        headers: getAuthHeaders()
    };

    try {
        const response = await fetch(url, { ...defaultOptions, ...options });
        const data = await response.json();

        if (!response.ok) {
            if (response.status === 401) {
                logout();
                return;
            }
            throw new Error(data.message || 'Something went wrong');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}
