const express = require('express');
const passport = require('passport');
const router = express.Router();

const {
    login,
    googleCallback,
    getMe,
    updateProfile,
    logout,
    verifyToken,
    demoLogin
} = require('../controllers/authController');

const { protect } = require('../middleware/auth');

// Check if Google OAuth is configured
const isGoogleConfigured = process.env.GOOGLE_CLIENT_ID && 
    process.env.GOOGLE_CLIENT_SECRET && 
    !process.env.GOOGLE_CLIENT_ID.includes('your-google') &&
    !process.env.GOOGLE_CLIENT_SECRET.includes('your-google');

// Public routes
router.post('/login', login);

// Google OAuth routes (only if configured)
if (isGoogleConfigured) {
    router.get('/google',
        passport.authenticate('google', { 
            scope: ['profile', 'email'],
            prompt: 'select_account',  // Force account selection
            accessType: 'offline'
        })
    );

    router.get('/google/callback',
        passport.authenticate('google', { failureRedirect: '/login.html?error=auth_failed' }),
        googleCallback
    );
} else {
    // Fallback routes when Google OAuth is not configured
    router.get('/google', (req, res) => {
        res.redirect(`${process.env.FRONTEND_URL}/login.html?error=google_not_configured`);
    });
    
    router.get('/google/callback', (req, res) => {
        res.redirect(`${process.env.FRONTEND_URL}/login.html?error=google_not_configured`);
    });
}

// Protected routes
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.post('/logout', protect, logout);
router.get('/verify', protect, verifyToken);

// Demo login (for testing)
router.post('/demo-login', demoLogin);

module.exports = router;
