import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import connectDB from './config/db';
import {
    authRoutes,
    postRoutes,
    lostfoundRoutes,
    marketplaceRoutes,
    messageRoutes,
    notificationRoutes,
    clubRoutes,
    adminRoutes,
    userRoutes,
    eventRoutes,
} from './routes';

// Load env vars
dotenv.config();

const app = express();

const envOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const allowedOrigins = Array.from(new Set([
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    'http://localhost:5176',
    'http://localhost:5177',
    ...envOrigins,
]));

console.log('[CORS] Allowed origins:', allowedOrigins);

// Middleware
app.use(cors((req, callback) => {
    const { origin, host } = req.headers;

    // The website this server serves itself, whatever address it is opened at.
    const isOwnWebsite = origin === `http://${host}` || origin === `https://${host}`;

    if (!origin || isOwnWebsite || allowedOrigins.includes(origin) || origin.startsWith('http://localhost:')) {
        return callback(null, { origin: true, credentials: true });
    }

    return callback(new Error(`CORS blocked for origin: ${origin}`));
}));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use(cookieParser());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/lostfound', lostfoundRoutes);
app.use('/api/marketplace', marketplaceRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/clubs', clubRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/events', eventRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// In the Docker container, this server also serves the built website. While
// developing there is usually no "dist" folder, and Vite serves it instead.
const websiteFolder = path.resolve('dist');
if (fs.existsSync(websiteFolder)) {
    app.use(express.static(websiteFolder));

    // Addresses such as /events belong to React, so send them the website too.
    app.use((req, res, next) => {
        if (req.method !== 'GET' || req.path.startsWith('/api')) {
            return next();
        }
        res.sendFile(path.join(websiteFolder, 'index.html'));
    });
}

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error(err.stack);

    if (err?.type === 'entity.too.large') {
        return res.status(413).json({
            success: false,
            message: 'Uploaded image is too large. Please choose a smaller image.',
        });
    }

    res.status(500).json({
        success: false,
        message: err.message || 'Internal server error',
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found',
    });
});

const PORT = process.env.PORT || 5000;

// Connect to the database first. If that fails, the app stops with an error
// instead of looking healthy while every request fails.
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});

export default app;
