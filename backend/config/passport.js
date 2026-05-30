const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');
const { ROLES } = require('./constants');

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user);
    } catch (error) {
        done(error, null);
    }
});

// Only configure Google Strategy if credentials are provided
if (process.env.GOOGLE_CLIENT_ID && 
    process.env.GOOGLE_CLIENT_SECRET && 
    !process.env.GOOGLE_CLIENT_ID.includes('your-google') &&
    !process.env.GOOGLE_CLIENT_SECRET.includes('your-google')) {
    
    passport.use(new GoogleStrategy({
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: `${process.env.BACKEND_URL}/api/auth/google/callback`,
        scope: ['profile', 'email'],
        accessType: 'offline',
        prompt: 'select_account' // Force account selection every time
    }, async (accessToken, refreshToken, profile, done) => {
        try {
            // Check if user already exists
            let user = await User.findOne({ googleId: profile.id });

            if (user) {
                // Update last login
                user.lastLogin = new Date();
                await user.save();
                return done(null, user);
            }

            // Check if email already exists (user registered differently)
            user = await User.findOne({ email: profile.emails[0].value });

            if (user) {
                // Link Google account to existing user
                user.googleId = profile.id;
                user.avatar = profile.photos[0]?.value || user.avatar;
                user.lastLogin = new Date();
                await user.save();
                return done(null, user);
            }

            // Create new user - check if admin email or new employee
            const email = profile.emails[0].value;
            const adminEmail = process.env.ADMIN_EMAIL || 'sarkar.showrav19@gmail.com';
            const isAdmin = email === adminEmail;

            user = await User.create({
                googleId: profile.id,
                email: email,
                name: profile.displayName,
                avatar: profile.photos[0]?.value,
                role: isAdmin ? ROLES.ADMIN : ROLES.EMPLOYEE,
                isActive: isAdmin, // Admin is active, employees need approval
                lastLogin: new Date()
            });

            done(null, user);
        } catch (error) {
            done(error, null);
        }
    }));
    
    console.log('✅ Google OAuth is configured');
} else {
    console.log('⚠️  Google OAuth not configured - using demo login instead');
    console.log('   To enable Google Sign-In:');
    console.log('   1. Visit https://console.cloud.google.com/apis/credentials');
    console.log('   2. Create OAuth 2.0 credentials');
    console.log('   3. Update GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env');
    console.log('   4. Set redirect URI to: http://localhost:3000/api/auth/google/callback');
}

module.exports = passport;
