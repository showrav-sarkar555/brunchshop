// Authentication JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Check for error messages in URL
    const urlParams = new URLSearchParams(window.location.search);
    const error = urlParams.get('error');
    
    if (error) {
        const errorMessage = document.getElementById('error-message');
        const errorText = {
            'inactive': 'Your account request is pending admin approval. Please contact the administrator.',
            'auth_failed': 'Authentication failed. Please try again.',
            'no_branch': 'You are not assigned to any branch. Please contact administrator.',
            'google_not_configured': 'Google Sign-In is not configured. Please use Demo Login or contact administrator to set up Google OAuth.'
        };
        
        errorMessage.querySelector('span').textContent = errorText[error] || 'An error occurred';
        errorMessage.classList.remove('hidden');
    }

    // Email/Password Login Form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            const errorMessage = document.getElementById('error-message');
            
            // Show loading state
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
            errorMessage.classList.add('hidden');
            
            try {
                const response = await fetch(API_BASE_URL + '/auth/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ email, password })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('user', JSON.stringify(data.user));
                    
                    // Redirect based on role
                    if (data.user.role === 'admin') {
                        window.location.href = '/pages/admin/dashboard.html';
                    } else {
                        window.location.href = '/pages/employee/dashboard.html';
                    }
                } else {
                    throw new Error(data.message || 'Login failed');
                }
            } catch (error) {
                errorMessage.querySelector('span').textContent = error.message || 'Invalid email or password';
                errorMessage.classList.remove('hidden');
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> <span>Sign In</span>';
            }
        });
    }

    // Google Login Button
    const googleLoginBtn = document.getElementById('google-login-btn');
    if (googleLoginBtn) {
        googleLoginBtn.addEventListener('click', function() {
            // Show loading state
            const originalHTML = googleLoginBtn.innerHTML;
            googleLoginBtn.disabled = true;
            googleLoginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Connecting...';
            
            // Redirect to Google OAuth
            window.location.href = API_BASE_URL + '/auth/google';
        });
    }

    // Demo Admin Login
    const demoAdminBtn = document.getElementById('demo-admin-btn');
    if (demoAdminBtn) {
        demoAdminBtn.addEventListener('click', async function() {
            await demoLogin('admin');
        });
    }

    // Demo Employee Login
    const demoEmployeeBtn = document.getElementById('demo-employee-btn');
    if (demoEmployeeBtn) {
        demoEmployeeBtn.addEventListener('click', async function() {
            await demoLogin('employee');
        });
    }
});

async function demoLogin(role) {
    const buttons = document.querySelectorAll('.btn-demo');
    buttons.forEach(btn => btn.disabled = true);

    const infoMessage = document.getElementById('info-message');
    const errorMessage = document.getElementById('error-message');
    if (infoMessage) {
        infoMessage.querySelector('span').textContent = 'Logging in...';
        infoMessage.classList.remove('hidden');
    }
    if (errorMessage) errorMessage.classList.add('hidden');

    let redirecting = false;
    try {
        const response = await fetch(API_BASE_URL + '/auth/demo-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role })
        });

        const data = await response.json();

        if (data.success) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            redirecting = true;
            // Redirect based on role
            if (data.user.role === 'admin') {
                window.location.href = '/pages/admin/dashboard.html';
            } else {
                window.location.href = '/pages/employee/dashboard.html';
            }
        } else {
            throw new Error(data.message || 'Login failed');
        }
    } catch (error) {
        if (errorMessage) {
            errorMessage.querySelector('span').textContent = error.message || 'Login failed';
            errorMessage.classList.remove('hidden');
        }
        if (infoMessage) infoMessage.classList.add('hidden');
    } finally {
        // Always re-enable buttons unless a redirect is in progress
        if (!redirecting) {
            buttons.forEach(btn => btn.disabled = false);
            if (infoMessage) infoMessage.classList.add('hidden');
        }
    }
}

// Check authentication on protected pages
function checkAuth(requiredRole = null) {
    const token = localStorage.getItem('token');
    const user = getCurrentUser();

    if (!token || !user) {
        window.location.href = '/login.html';
        return false;
    }

    if (requiredRole && user.role !== requiredRole) {
        if (user.role === 'admin') {
            window.location.href = '/pages/admin/dashboard.html';
        } else {
            window.location.href = '/pages/employee/dashboard.html';
        }
        return false;
    }

    return true;
}

// Note: getCurrentUser() is defined in config.js (loaded before this file)

// Extended logout function - calls server-side logout then cleans up
// Overrides the basic version in config.js with API call support
async function logout() {
    try {
        await apiRequest('/auth/logout', { method: 'POST' });
    } catch (error) {
        console.error('Logout error:', error);
    } finally {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        
        // Redirect to login page
        // Google OAuth with prompt: 'select_account' will force account picker
        window.location.href = '/login.html';
    }
}
