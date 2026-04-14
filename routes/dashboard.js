const express = require('express');
const router = express.Router();
const { authenticate, requireBusiness } = require('../middleware/auth');
const Review = require('../models/Review');
const Business = require('../models/Business');

router.use(authenticate);
router.use(requireBusiness);

// ==========================================
// DASHBOARD OVERVIEW STATS
// ==========================================
router.get('/stats', async (req, res) => {
  try {
    const businessId = req.user.businessId;

    const totalReviews = await Review.countDocuments({ businessId });
    const filteredReviews = await Review.countDocuments({ businessId, status: 'filtered' });
    const positiveReviews = await Review.countDocuments({
      businessId,
      status: { $in: ['ai_generated', 'copied', 'redirected_to_google'] }
    });

    const ratingAgg = await Review.aggregate([
      { $match: { businessId } },
      { $group: { _id: null, avg: { $avg: '$rating' } } }
    ]);
    const avgRating = ratingAgg[0]?.avg || 0;

    const distribution = await Review.aggregate([
      { $match: { businessId } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    const ratingDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    distribution.forEach(d => { ratingDist[d._id] = d.count; });

    const now = new Date();
    const thisWeekStart = new Date(now);
    thisWeekStart.setDate(now.getDate() - 7);
    const lastWeekStart = new Date(thisWeekStart);
    lastWeekStart.setDate(thisWeekStart.getDate() - 7);

    const thisWeek = await Review.countDocuments({
      businessId,
      createdAt: { $gte: thisWeekStart }
    });
    const lastWeek = await Review.countDocuments({
      businessId,
      createdAt: { $gte: lastWeekStart, $lt: thisWeekStart }
    });

    const recentReviews = await Review.find({ businessId })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('rating reviewText status customerName createdAt feedbackText');

    res.json({
      overview: {
        totalReviews,
        filteredReviews,
        positiveReviews,
        avgRating: Math.round(avgRating * 10) / 10,
        conversionRate: totalReviews > 0
          ? Math.round((positiveReviews / totalReviews) * 100)
          : 0
      },
      ratingDistribution: ratingDist,
      trend: {
        thisWeek,
        lastWeek,
        change: lastWeek > 0
          ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100)
          : thisWeek > 0 ? 100 : 0
      },
      recentReviews
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// ALL REVIEWS (with filters)
// ==========================================
router.get('/reviews', async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { status, rating, page = 1, limit = 20 } = req.query;

    const filter = { businessId };
    if (status) filter.status = status;
    if (rating) filter.rating = parseInt(rating);

    const total = await Review.countDocuments(filter);
    const reviews = await Review.find(filter)
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    res.json({
      reviews,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// UPDATE BUSINESS SETTINGS
// ==========================================
router.put('/settings', async (req, res) => {
  try {
    const {
      name, primaryColor, logo,
      aiContext, aiKeywords, industry
    } = req.body;

    const updates = {};
    if (name) updates.name = name;
    if (primaryColor) updates.primaryColor = primaryColor;
    if (logo !== undefined) updates.logo = logo;
    if (aiContext !== undefined) updates.aiContext = aiContext;
    if (aiKeywords) updates.aiKeywords = aiKeywords;
    if (industry) updates.industry = industry;

    const business = await Business.findByIdAndUpdate(
      req.user.business._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.json({ success: true, business });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
