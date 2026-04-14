const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { authenticate, adminOrManager } = require('../middleware/auth');
const { oauth2Client, getAuthUrl } = require('../config/googleAuth');
const GoogleBusinessService = require('../services/googleBusiness');
const GoogleReview = require('../models/GoogleReview');
const Review = require('../models/Review');
const User = require('../models/User');

function generateOAuthState() {
  const ts = Date.now().toString();
  const hmac = crypto.createHmac('sha256', process.env.JWT_SECRET).update(ts).digest('hex');
  return `${ts}.${hmac}`;
}

function verifyOAuthState(state) {
  if (!state) return false;
  const [ts, hmac] = state.split('.');
  if (!ts || !hmac) return false;
  const expected = crypto.createHmac('sha256', process.env.JWT_SECRET).update(ts).digest('hex');
  const valid = crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(expected));
  const age = Date.now() - parseInt(ts, 10);
  return valid && age < 10 * 60 * 1000; // 10 minutes
}

// ==========================================
// CONNECT GOOGLE ACCOUNT (Manager OAuth)
// ==========================================
router.get('/connect', authenticate, adminOrManager, (req, res) => {
  const state = generateOAuthState();
  const authUrl = getAuthUrl(state);
  res.json({ authUrl });
});

// OAuth callback
router.get('/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code || !verifyOAuthState(state)) {
      return res.redirect('/admin?google=error');
    }

    const { tokens } = await oauth2Client.getToken(code);

    const admin = await User.findOne({ role: 'super_admin' });
    if (admin) {
      admin.googleTokens = {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiryDate: new Date(tokens.expiry_date)
      };
      await admin.save();
    }

    res.redirect('/admin?google=connected');
  } catch (error) {
    console.error('Google OAuth error:', error);
    res.redirect('/admin?google=error');
  }
});

// ==========================================
// CHECK CONNECTION STATUS
// ==========================================
router.get('/status', authenticate, adminOrManager, async (req, res) => {
  try {
    const admin = await User.findOne({
      role: { $in: ['super_admin', 'seo_manager'] },
      'googleTokens.refreshToken': { $exists: true, $ne: null }
    });

    res.json({
      connected: !!admin,
      email: admin ? process.env.GOOGLE_MANAGER_EMAIL : null,
      lastTokenRefresh: admin?.googleTokens?.expiryDate
    });
  } catch (err) {
    res.json({ connected: false });
  }
});

// ==========================================
// SYNC GOOGLE REVIEWS FOR A BUSINESS
// ==========================================
router.post('/sync-reviews/:businessId', authenticate, adminOrManager, async (req, res) => {
  try {
    const result = await GoogleBusinessService.syncReviews(req.params.businessId);
    res.json({ success: true, message: `Synced ${result.synced} new reviews`, ...result });
  } catch (err) {
    console.error('Sync reviews error:', err);
    res.status(500).json({ error: 'Failed to sync reviews.' });
  }
});

// ==========================================
// GET ALL REVIEWS (Google + Internal combined)
// ==========================================
router.get('/reviews/:businessId', authenticate, async (req, res) => {
  try {
    const { businessId } = req.params;
    const { source, page = 1, limit = 20 } = req.query;

    if (req.user.role === 'client' && req.user.businessId !== businessId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const googleReviews = await GoogleReview.find({ businessId }).sort({ createTime: -1 });
    const internalReviews = await Review.find({ businessId }).sort({ createdAt: -1 });

    const combined = [
      ...googleReviews.map(r => ({
        id: r._id,
        source: 'google',
        rating: r.starRating,
        text: r.comment,
        author: r.reviewer.displayName,
        authorPhoto: r.reviewer.profilePhotoUrl,
        date: r.createTime,
        reply: r.reply?.comment || null,
        sentiment: r.sentiment,
        status: 'published_on_google'
      })),
      ...internalReviews.map(r => ({
        id: r._id,
        source: 'qr_system',
        rating: r.rating,
        text: r.reviewText || r.feedbackText,
        author: r.customerName,
        authorPhoto: null,
        date: r.createdAt,
        reply: null,
        sentiment: r.rating >= 4 ? 'positive' : r.rating === 3 ? 'neutral' : 'negative',
        status: r.status
      }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    const filtered = source ? combined.filter(r => r.source === source) : combined;

    const startIdx = (page - 1) * limit;
    const paginated = filtered.slice(startIdx, startIdx + parseInt(limit));

    const googleCount = googleReviews.length;
    const internalCount = internalReviews.length;
    const googleAvg = googleCount > 0 ? googleReviews.reduce((s, r) => s + r.starRating, 0) / googleCount : 0;
    const internalAvg = internalCount > 0 ? internalReviews.reduce((s, r) => s + r.rating, 0) / internalCount : 0;

    res.json({
      reviews: paginated,
      stats: {
        google: { count: googleCount, avgRating: Math.round(googleAvg * 10) / 10 },
        internal: { count: internalCount, avgRating: Math.round(internalAvg * 10) / 10 },
        total: filtered.length
      },
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: filtered.length,
        pages: Math.ceil(filtered.length / limit)
      }
    });
  } catch (err) {
    console.error('Get reviews error:', err);
    res.status(500).json({ error: 'Failed to retrieve reviews.' });
  }
});

// ==========================================
// LIST GBP ACCOUNTS
// ==========================================
router.get('/accounts', authenticate, adminOrManager, async (req, res) => {
  try {
    const accounts = await GoogleBusinessService.listAccounts();
    res.json({ accounts });
  } catch (err) {
    console.error('List accounts error:', err);
    res.status(500).json({ error: 'Failed to retrieve accounts.' });
  }
});

// ==========================================
// LIST LOCATIONS UNDER AN ACCOUNT
// ==========================================
router.get('/locations/:accountId', authenticate, adminOrManager, async (req, res) => {
  try {
    const locations = await GoogleBusinessService.listLocations(req.params.accountId);
    res.json({ locations });
  } catch (err) {
    console.error('List locations error:', err);
    res.status(500).json({ error: 'Failed to retrieve locations.' });
  }
});

module.exports = router;
