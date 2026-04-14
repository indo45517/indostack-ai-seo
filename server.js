require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');

// Routes
const apiRoutes = require('./routes/api');
const authRoutes = require('./routes/auth');
const qrRoutes = require('./routes/qr');
const googleRoutes = require('./routes/google');
const seoTaskRoutes = require('./routes/seoTasks');
const citationRoutes = require('./routes/citations');
const backlinkRoutes = require('./routes/backlinks');
const noteRoutes = require('./routes/notes');
const dashboardRoutes = require('./routes/dashboard');
const seoRoutes = require('./routes/seo');
const reportRoutes = require('./routes/reports');
const adminRoutes = require('./routes/admin');

const { authenticate, adminOnly } = require('./middleware/auth');

const app = express();

// Security
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", "https:", "data:"],
      objectSrc: ["'none'"],
      frameSrc: ["'none'"]
    }
  }
}));
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['http://localhost:3000'];
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Rate limiting — general API
app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false }));
// Strict rate limit on login (5 attempts per 15 min)
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 5, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false });
app.use('/api/auth/login', loginLimiter);

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// ====== PUBLIC API ROUTES ======
app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);
app.use('/api/qr', qrRoutes);

// ====== CUSTOMER REVIEW PAGE ======
app.get('/review/:businessId', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ====== AUTH PAGES ======
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});
// Signup page disabled — accounts created by admin only
// app.get('/signup', (req, res) => {
//   res.sendFile(path.join(__dirname, 'public', 'signup.html'));
// });

// ====== PROTECTED API ROUTES ======
app.use('/api/google', googleRoutes);
app.use('/api/seo-tasks', seoTaskRoutes);
app.use('/api/citations', citationRoutes);
app.use('/api/backlinks', backlinkRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/seo', seoRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);

// ====== CLIENT DASHBOARD SPA ======
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard', 'index.html'));
});
app.get('/dashboard/*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard', 'index.html'));
});

// ====== ADMIN CLIENT MANAGE PAGE ======
app.get('/manage/:businessId', authenticate, adminOnly, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'manage.html'));
});

// ====== ADMIN PANEL (Protected) ======
app.get('/admin', authenticate, adminOnly, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// ====== DATABASE ======
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(process.env.PORT || 3000, () => {
      console.log(`🚀 ${process.env.PLATFORM_NAME || 'Indostack SEO Platform'} running on port ${process.env.PORT || 3000}`);
    });
  })
  .catch(err => console.error('DB Error:', err));

