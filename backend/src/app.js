const express = require('express');
const dotenv = require('dotenv');
dotenv.config();

const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const resumeRoutes = require('./routes/resume');
const interviewRoutes = require('./routes/interview');
const sessionRoutes = require('./routes/session');
const historyRoutes = require('./routes/history');
const bookmarkRoutes = require('./routes/bookmarks');


const app = express();

// Middleware
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));
app.use(express.json());
app.use(cookieParser());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/bookmarks', bookmarkRoutes);

// Test route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Global error handler (must be after routes)
app.use(errorHandler);

module.exports = app;

