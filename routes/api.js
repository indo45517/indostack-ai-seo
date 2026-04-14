const express = require('express');
const router = express.Router();
const Business = require('../models/Business');
const User = require('../models/User');
const Review = require('../models/Review');
const axios = require('axios');

// ==========================================
// GET business config (called by landing page)
// ==========================================
router.get('/business/:businessId', async (req, res) => {
  try {
    const business = await Business.findOne({
      businessId: req.params.businessId,
      isActive: true
    });

    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    // Only send public info (no secrets)
    res.json({
      name: business.name,
      industry: business.industry,
      logo: business.logo,
      primaryColor: business.primaryColor,
      googleReviewUrl: business.googleReviewUrl,
      aiKeywords: business.aiKeywords
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// CREATE new business (admin use)
// ==========================================
router.post('/business', async (req, res) => {
  try {
    const { name, googlePlaceId, industry, aiContext, aiKeywords, primaryColor, logo } = req.body;

    const business = await Business.create({
      name,
      googlePlaceId,
      industry,
      aiContext,
      aiKeywords,
      primaryColor,
      logo
    });

    res.status(201).json({
      success: true,
      businessId: business.businessId,
      reviewPageUrl: `${process.env.BASE_URL}/review/${business.businessId}`,
      qrCodeUrl: `${process.env.BASE_URL}/api/qr/${business.businessId}`,
      googleReviewUrl: business.googleReviewUrl
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// GENERATE AI review via n8n webhook
// ==========================================
router.post('/generate-review', async (req, res) => {
  try {
    const { businessId, rating, keywords } = req.body;

    // Validate inputs
    if (!businessId || typeof businessId !== 'string') {
      return res.status(400).json({ error: 'Invalid businessId' });
    }
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Invalid rating' });
    }

    // Fetch business context
    const business = await Business.findOne({ businessId });
    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    // Call n8n webhook to generate review
    const n8nResponse = await axios.post(process.env.N8N_WEBHOOK_URL, {
      businessName: business.name,
      industry: business.industry,
      rating,
      aiContext: business.aiContext,
      keywords: [...(Array.isArray(keywords) ? keywords : []), ...(business.aiKeywords || [])]
    }, {
      timeout: 15000 // 15 sec timeout
    });

    res.json({
      success: true,
      review: n8nResponse.data.review
    });
  } catch (err) {
    console.error('AI generation error:', err.message);

    // Fallback: simple template if n8n is down
    const business = await Business.findOne({ businessId: req.body.businessId });
    const fallback = getFallbackReview(business?.name || 'this place', req.body.rating);

    res.json({
      success: true,
      review: fallback,
      fallback: true
    });
  }
});

// Simple fallback reviews if n8n is unavailable
function getFallbackReview(businessName, rating) {
  const reviews = {
    3: [
      `Decent experience at ${businessName}. Service was alright and got what I needed. Nothing extraordinary but no complaints either.`,
      `${businessName} was okay. Pretty standard experience, staff was friendly enough. Might visit again.`
    ],
    4: [
      `Really enjoyed my visit to ${businessName}. The team was professional and attentive. Would definitely recommend to friends.`,
      `Great experience at ${businessName}. Everything was well-organized and the quality was impressive. Will be coming back.`
    ],
    5: [
      `Amazing experience at ${businessName}! The attention to detail and quality of service was outstanding. Truly exceeded my expectations.`,
      `${businessName} is top-notch. From the moment I walked in, everything was perfect. Can't recommend them enough.`
    ]
  };

  const options = reviews[rating] || reviews[4];
  return options[Math.floor(Math.random() * options.length)];
}

// ==========================================
// LIST all businesses (for admin dashboard)
// ==========================================
router.get('/businesses', async (req, res) => {
  try {
    const businesses = await Business.find({ isActive: true })
      .select('businessId name industry primaryColor logo googlePlaceId createdAt')
      .sort({ createdAt: -1 });

    res.json({ businesses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// DEACTIVATE (soft delete) a business
// ==========================================
router.delete('/business/:businessId', async (req, res) => {
  try {
    const business = await Business.findOneAndUpdate(
      { businessId: req.params.businessId },
      { isActive: false, deactivatedAt: new Date() },
      { new: true }
    );

    if (!business) return res.status(404).json({ error: 'Business not found' });
    res.json({
      success: true,
      message: `${business.name} deactivated`,
      businessId: business.businessId
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// RE-ACTIVATE a business
// ==========================================
router.patch('/business/:businessId/activate', async (req, res) => {
  try {
    const business = await Business.findOneAndUpdate(
      { businessId: req.params.businessId },
      { isActive: true, deactivatedAt: null },
      { new: true }
    );

    if (!business) return res.status(404).json({ error: 'Business not found' });
    res.json({
      success: true,
      message: `${business.name} re-activated`,
      businessId: business.businessId
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// TRACK: Log initial review event (called when customer submits rating)
// ==========================================
router.post('/track', async (req, res) => {
  try {
    const { businessId, rating, status, feedbackText, customerName } = req.body;

    if (!businessId || typeof businessId !== 'string') {
      return res.status(400).json({ error: 'Invalid businessId' });
    }
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Invalid rating' });
    }

    const business = await Business.findOne({ businessId, isActive: true });
    if (!business) {
      return res.status(404).json({ error: 'Business not found' });
    }

    const validStatuses = ['filtered', 'ai_generated', 'copied', 'redirected_to_google'];
    const safeStatus = validStatuses.includes(status) ? status : (rating < 3 ? 'filtered' : 'ai_generated');

    const review = await Review.create({
      business: business._id,
      businessId,
      rating: parseInt(rating),
      status: safeStatus,
      feedbackText: typeof feedbackText === 'string' ? feedbackText.substring(0, 1000) : '',
      customerName: typeof customerName === 'string' ? customerName.substring(0, 100) : 'Anonymous',
      wasAutoGenerated: safeStatus === 'ai_generated',
      source: 'qr_code',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ? req.headers['user-agent'].substring(0, 200) : ''
    });

    res.status(201).json({ success: true, reviewId: review._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// TRACK: Update review status as customer progresses
// ==========================================
router.patch('/track/:reviewId', async (req, res) => {
  try {
    const { status, reviewText, feedbackText } = req.body;
    const validStatuses = ['filtered', 'ai_generated', 'copied', 'redirected_to_google'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const updates = { status };
    if (typeof reviewText === 'string') updates.reviewText = reviewText.substring(0, 2000);
    if (typeof feedbackText === 'string') updates.feedbackText = feedbackText.substring(0, 1000);

    await Review.findByIdAndUpdate(req.params.reviewId, { $set: updates });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// ONBOARD CLIENT (Create Business + User Account)
// ==========================================
router.post('/onboard', async (req, res) => {
  try {
    const {
      name, googlePlaceId, industry,
      aiContext, aiKeywords, primaryColor, logo,
      clientEmail, clientPassword, clientName, clientPhone
    } = req.body;

    // 1. Create business
    const business = await Business.create({
      name, googlePlaceId, industry,
      aiContext, aiKeywords, primaryColor, logo
    });

    // 2. Create or link user account
    let user = null;
    if (clientEmail && clientPassword) {
      const existing = await User.findOne({ email: clientEmail.toLowerCase() });
      if (existing) {
        existing.business = business._id;
        existing.businessId = business.businessId;
        await existing.save();
        user = existing;
      } else {
        user = await User.create({
          email: clientEmail.toLowerCase(),
          password: clientPassword,
          name: clientName || name,
          phone: clientPhone || '',
          role: 'client',
          business: business._id,
          businessId: business.businessId
        });
      }
    }

    res.status(201).json({
      success: true,
      businessId: business.businessId,
      reviewPageUrl: `${process.env.BASE_URL}/review/${business.businessId}`,
      qrCodeUrl: `${process.env.BASE_URL}/api/qr/${business.businessId}`,
      googleReviewUrl: business.googleReviewUrl,
      clientAccount: user ? {
        email: user.email,
        name: user.name,
        dashboardUrl: `${process.env.BASE_URL}/dashboard`
      } : null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
