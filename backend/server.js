require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const passport = require('./config/passport');
const connectDB = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const path = require('path');

// Connect to Database
connectDB();

const app = express();

// CORS Configuration - Allow all localhost origins in development
const allowedOrigins = [
    'http://localhost:5500',
    'http://localhost:3000',
    'http://127.0.0.1:5500',
    'http://127.0.0.1:3000',
    process.env.FRONTEND_URL
];

app.use(cors({
    origin: function(origin, callback) {
        // Allow requests with no origin (mobile apps, curl, etc.)
        if (!origin) return callback(null, true);
        
        // Allow any localhost origin in development
        if (process.env.NODE_ENV === 'development' && 
            (origin.includes('localhost') || origin.includes('127.0.0.1'))) {
            return callback(null, true);
        }
        
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        
        callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body Parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Session (required for Passport)
app.use(session({
    secret: process.env.SESSION_SECRET || 'your-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Passport Initialization
app.use(passport.initialize());
app.use(passport.session());

// Static Files (for uploaded images)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/branches', require('./routes/branchRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/inventory', require('./routes/inventoryRoutes'));
app.use('/api/sales', require('./routes/salesRoutes'));
app.use('/api/employees', require('./routes/employeeRoutes'));
app.use('/api/offers', require('./routes/offerRoutes'));
app.use('/api/defects', require('./routes/defectRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/returns', require('./routes/returnRoutes'));
app.use('/api/customers', require('./routes/customerRoutes'));
app.use('/api/stock-transfers', require('./routes/stockTransferRoutes'));

// Health Check
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// API Documentation endpoint
app.get('/api', (req, res) => {
    res.json({
        success: true,
        message: 'Branch Shop Management System API',
        version: '1.0.0',
        endpoints: {
            auth: '/api/auth',
            branches: '/api/branches',
            products: '/api/products',
            inventory: '/api/inventory',
            sales: '/api/sales',
            employees: '/api/employees',
            offers: '/api/offers',
            defects: '/api/defects',
            reports: '/api/reports',
            returns: '/api/returns'
        }
    });
});

// Error Handlers
app.use(notFound);
app.use(errorHandler);

// Start Server
const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🏪 Branch Shop Management System API                     ║
║                                                            ║
║   Server running in ${(process.env.NODE_ENV || 'development').padEnd(12)} mode                 ║
║   Port: ${PORT}                                              ║
║   URL: http://localhost:${PORT}                              ║
║                                                            ║
║   API Docs: http://localhost:${PORT}/api                     ║
║   Health: http://localhost:${PORT}/api/health                ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
    `);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
    console.error(`❌ Unhandled Rejection: ${err.message}`);
    server.close(() => process.exit(1));
});

module.exports = app;
