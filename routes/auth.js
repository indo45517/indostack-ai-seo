const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const TOKEN_EXPIRY = '7d';
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
};

// ==========================================
// SIGNUP — disabled, accounts created by admin only
// ==========================================
// router.post('/signup', async (req, res) => {
//   try {
//     const { email, password, name, phone } = req.body;
//     if (!email || !password || !name) {
//       return res.status(400).json({ error: 'Email, password, and name are required' });
//     }
//     if (password.length < 6) {
//       return res.status(400).json({ error: 'Password must be at least 6 characters' });
//     }
//     const existing = await User.findOne({ email: email.toLowerCase() });
//     if (existing) {
//       return res.status(400).json({ error: 'Email already registered' });
//     }
//     const user = await User.create({ email: email.toLowerCase(), password, name, phone: phone || '' });
//     const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
//     res.cookie('token', token, COOKIE_OPTIONS);
//     res.status(201).json({ success: true, token, user: { id: user._id, email: user.email, name: user.name, role: user.role, business: null } });
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

// ==========================================
// LOGIN
// ==========================================
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
      isActive: true
    }).populate('business');

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    user.lastLogin = new Date();
    user.loginCount += 1;
    await user.save();

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: TOKEN_EXPIRY, algorithm: 'HS256' }
    );

    res.cookie('token', token, COOKIE_OPTIONS);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        business: user.business ? {
          id: user.business.businessId,
          name: user.business.name
        } : null
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// ==========================================
// LOGOUT
// ==========================================
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ success: true });
});

// ==========================================
// GET CURRENT USER
// ==========================================
router.get('/me', async (req, res) => {
  try {
    const token = req.cookies?.token ||
                  req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ error: 'Not logged in' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const user = await User.findById(decoded.userId).populate('business');

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid session' });
    }

    res.json({
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone,
        business: user.business ? {
          id: user.business.businessId,
          name: user.business.name,
          industry: user.business.industry,
          primaryColor: user.business.primaryColor
        } : null,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt
      }
    });
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

module.exports = router;
