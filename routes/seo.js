const express = require('express');
const router = express.Router();
const { authenticate, requireBusiness } = require('../middleware/auth');
const Review = require('../models/Review');
const Business = require('../models/Business');

router.use(authenticate);
router.use(requireBusiness);

// ==========================================
// SEO SCORE & METRICS
// ==========================================
router.get('/score', async (req, res) => {
  try {
    const businessId = req.user.businessId;

    const totalReviews = await Review.countDocuments({ businessId });
    const positiveReviews = await Review.countDocuments({
      businessId,
      rating: { $gte: 3 }
    });

    const ratingAgg = await Review.aggregate([
      { $match: { businessId } },
      { $group: { _id: null, avg: { $avg: '$rating' } } }
    ]);
    const avgRating = ratingAgg[0]?.avg || 0;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentReviewCount = await Review.countDocuments({
      businessId,
      createdAt: { $gte: thirtyDaysAgo }
    });

    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    const last90Days = await Review.countDocuments({
      businessId,
      createdAt: { $gte: ninetyDaysAgo }
    });
    const velocityPerWeek = Math.round((last90Days / 13) * 10) / 10;

    // SEO Score calculation (0-100)
    let seoScore = 0;

    // Factor 1: Total review count (max 25 points)
    if (totalReviews >= 100) seoScore += 25;
    else if (totalReviews >= 50) seoScore += 20;
    else if (totalReviews >= 20) seoScore += 15;
    else if (totalReviews >= 10) seoScore += 10;
    else seoScore += Math.min(totalReviews, 5);

    // Factor 2: Average rating (max 25 points)
    seoScore += Math.round((avgRating / 5) * 25);

    // Factor 3: Recent activity (max 25 points)
    if (recentReviewCount >= 10) seoScore += 25;
    else if (recentReviewCount >= 5) seoScore += 20;
    else if (recentReviewCount >= 2) seoScore += 15;
    else if (recentReviewCount >= 1) seoScore += 10;

    // Factor 4: Review velocity (max 25 points)
    if (velocityPerWeek >= 5) seoScore += 25;
    else if (velocityPerWeek >= 3) seoScore += 20;
    else if (velocityPerWeek >= 1) seoScore += 15;
    else if (velocityPerWeek > 0) seoScore += 10;

    // Keyword analysis from reviews
    const allReviews = await Review.find({
      businessId,
      reviewText: { $ne: '' }
    }).select('reviewText');

    const keywords = extractKeywords(
      allReviews.map(r => r.reviewText).join(' ')
    );

    const monthlyData = await Review.aggregate([
      { $match: { businessId } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 },
          avgRating: { $avg: '$rating' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 }
    ]);

    res.json({
      seoScore: Math.min(seoScore, 100),
      scoreBreakdown: {
        reviewCount: { score: Math.min(25, totalReviews >= 100 ? 25 : totalReviews >= 50 ? 20 : totalReviews >= 20 ? 15 : totalReviews >= 10 ? 10 : Math.min(totalReviews, 5)), max: 25, value: totalReviews },
        avgRating: { score: Math.round((avgRating / 5) * 25), max: 25, value: Math.round(avgRating * 10) / 10 },
        recentActivity: { score: recentReviewCount >= 10 ? 25 : recentReviewCount >= 5 ? 20 : recentReviewCount >= 2 ? 15 : recentReviewCount >= 1 ? 10 : 0, max: 25, value: recentReviewCount },
        velocity: { score: Math.min(Math.round(velocityPerWeek * 5), 25), max: 25, value: velocityPerWeek }
      },
      metrics: {
        totalReviews,
        positiveReviews,
        avgRating: Math.round(avgRating * 10) / 10,
        recentReviews: recentReviewCount,
        velocityPerWeek,
        positiveRate: totalReviews > 0
          ? Math.round((positiveReviews / totalReviews) * 100)
          : 0
      },
      topKeywords: keywords.slice(0, 15),
      monthlyTrend: monthlyData,
      recommendations: generateRecommendations(seoScore, totalReviews, avgRating, velocityPerWeek)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function extractKeywords(text) {
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to',
    'for', 'of', 'with', 'by', 'is', 'was', 'are', 'were', 'been',
    'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
    'could', 'should', 'may', 'might', 'can', 'shall', 'it', 'its',
    'this', 'that', 'these', 'those', 'i', 'me', 'my', 'we', 'our',
    'you', 'your', 'he', 'she', 'they', 'them', 'their', 'very',
    'really', 'just', 'also', 'so', 'than', 'then', 'not', 'no',
    'from', 'about', 'up', 'out', 'if', 'there', 'here', 'all',
    'been', 'more', 'when', 'who', 'which', 'what', 'how', 'much'
  ]);

  const words = text.toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 2 && !stopWords.has(w));

  const freq = {};
  words.forEach(w => { freq[w] = (freq[w] || 0) + 1; });

  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .map(([word, count]) => ({ word, count }));
}

function generateRecommendations(score, totalReviews, avgRating, velocity) {
  const recs = [];

  if (totalReviews < 10) {
    recs.push({
      priority: 'high',
      icon: '📢',
      title: 'Get More Reviews',
      description: 'You have fewer than 10 reviews. Place QR codes at checkout, on receipts, and in follow-up messages.'
    });
  }

  if (avgRating < 4.0 && totalReviews > 5) {
    recs.push({
      priority: 'high',
      icon: '⭐',
      title: 'Improve Average Rating',
      description: `Your average is ${avgRating.toFixed(1)}/5. Focus on service quality and respond to negative feedback quickly.`
    });
  }

  if (velocity < 1) {
    recs.push({
      priority: 'medium',
      icon: '📈',
      title: 'Increase Review Frequency',
      description: "You're getting less than 1 review per week. Consistent reviews signal activity to Google."
    });
  }

  if (totalReviews >= 10 && avgRating >= 4.0) {
    recs.push({
      priority: 'low',
      icon: '🎯',
      title: 'Respond to Reviews on Google',
      description: 'Responding to reviews (even positive ones) boosts your local SEO ranking.'
    });
  }

  if (score >= 70) {
    recs.push({
      priority: 'low',
      icon: '🏆',
      title: 'Great SEO Health!',
      description: 'Your review profile is strong. Keep up the consistency and engage with your reviewers.'
    });
  }

  return recs;
}

module.exports = router;
