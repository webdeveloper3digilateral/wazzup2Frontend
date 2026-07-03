const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const colors = require('colors');
const connectDB = require("./config/db");
const { loggerMiddleware } = require("./Bucket/Logger");
const path = require('path');
const socket = require('./WebSocket');
const { connectDatabases, getModels } = require('./config/multidb');

// Load environment variables
dotenv.config();

const app = express();
const server = http.createServer(app);

// WebSocket initialization - pass dbType support
const io = socket.init(server);

// Make io and db helpers available to routes
app.set('io', io);
app.set('getModels', getModels);

// Session cleanup cron (make sure the path is correct)
try {
    require("./cron/sessionCron.js");
} catch (error) {
    console.error("Failed to load session cron:", error.message);
}

// Connect to databases asynchronously before starting server
let databasesConnected = false;

const initializeDatabases = async () => {
    try {
        await connectDatabases();
        databasesConnected = true;
        console.log('✅ All databases initialized successfully');
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        process.exit(1); // Exit if database connection fails
    }
};

// Initialize databases before handling requests
initializeDatabases();

// Middleware
app.use(loggerMiddleware);

// CORS configuration - allow all origins for development
app.use(cors({
    origin: true, // Allow all origins in development
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-db-type']
}));

// 🔥 Middleware to capture dbType from headers and make it available in req
app.use((req, res, next) => {
    // Check if databases are initialized
    if (!databasesConnected) {
        return res.status(503).json({ 
            error: 'Databases still initializing, please try again in a moment',
            status: 'initializing'
        });
    }
    
    // Get dbType from query params, headers, 
    const dbType = req.query.dbType || req.headers['x-db-type'];
    req.dbType = dbType;
    
    // Also make it available in res.locals for templates (if any)
    res.locals.dbType = dbType;
    
    // Log for debugging (optional - remove in production)
    if (process.env.NODE_ENV !== 'production') {
        console.log(`📊 Request to ${req.method} ${req.path} - dbType: ${dbType}`);
    }
    
    next();
});

app.use(express.urlencoded({ extended: true }));
app.use(express.json({
  limit: "50mb"
}));

app.use(express.urlencoded({
  extended: true,
  limit: "50mb"
}));

// Serve static files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/s3_uploads", express.static(path.join(__dirname, "s3_uploads")));
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
const UserRoute = require("./routes/UserRoute");
const AdminRoute = require("./routes/AdminRoute");
const PobRoute = require("./routes/PobRoute");

// Early logging for Flow endpoints to debug timeout issues
app.use('/api/admin/create-sign-in', (req, res, next) => {
    console.log("⚡ REQUEST ARRIVED at /api/admin/create-sign-in -", new Date().toISOString());
    next();
});

// Pass dbType to routes via req
app.use('/api/user', (req, res, next) => {
    req.dbType = req.query.dbType || req.headers['x-db-type'];
    next();
}, UserRoute);
app.use("/api/admin/webhook", (req, res, next) => {
  console.log("🚨 WEBHOOK ROUTE REACHED");
  console.log(req.method);
  next();
});
app.use('/api/admin', (req, res, next) => {
    req.dbType = req.query.dbType || req.headers['x-db-type'];
    next();
}, AdminRoute);

app.use('/api/pob', (req, res, next) => {
    req.dbType = req.query.dbType || req.headers['x-db-type'];
    next();
}, PobRoute);

app.set('trust proxy', true);

// Health check endpoint - also returns current db status
app.get('/api/health', async (req, res) => {
    const { getDbStatus } = require('./config/multidb');
    const dbStatus = getDbStatus();
    
    res.json({ 
        status: 'OK',
        message: 'Wazzup Backend is running',
        timestamp: new Date().toISOString(),
        databases: dbStatus
    });
});

app.get("/", (req, res) => {
    res.send("Welcome to Wazzup Backend");
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        message: 'Something went wrong!',
        error: process.env.NODE_ENV === 'production' ? {} : err.message
    });
});

// Handle 404 routes - keep this but make sure it doesn't interfere with frontend routes
app.use((req, res) => {
    // Only return 404 for API routes, not for frontend routes
    if (req.path.startsWith('/api/')) {
        res.status(404).json({ message: 'API route not found' });
    } else {
        // For non-API routes, serve the frontend (if you're serving frontend from backend)
        // res.sendFile(path.join(__dirname, 'public', 'index.html'));
        res.status(404).json({ message: 'Route not found' });
    }
});

const port = process.env.PORT || 7821;

// Wait for databases to be connected before starting server
const startServer = async () => {
    // Wait for database initialization
    let waitCount = 0;
    while (!databasesConnected && waitCount < 30) {
        await new Promise(resolve => setTimeout(resolve, 100));
        waitCount++;
    }
    
    if (!databasesConnected) {
        console.error('❌ Databases failed to initialize within timeout');
        process.exit(1);
    }
    
    server.listen(port, () => {
        console.log(`🚀 Server is Running on http://localhost:${port}`.bgCyan.black);
        const { getDbStatus } = require('./config/multidb');
        const dbStatus = getDbStatus();
        console.log(`📊 DB Status:`, dbStatus);
    });
};

startServer();

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
        // Close database connections if needed
        process.exit(0);
    });
});
