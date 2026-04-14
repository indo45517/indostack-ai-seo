const Review = require('../models/Review');
const GoogleReview = require('../models/GoogleReview');

/**
 * Calculate SEO score (0-100) for a business based on review data
 */
async function calculateSeoScore(businessId) {
  const now = new Date();
  const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
  const ninetyDaysAgo = new Date(now - 90 * 24 * 60 * 60 * 1000);

  // Combine internal + Google reviews
  const internalReviews = await Review.find({ businessId });
  const googleReviews = await GoogleReview.find({ businessId });

  const allRatings = [
    ...internalReviews.map(r => ({ rating: r.rating, date: r.createdAt })),
    ...googleReviews.map(r => ({ rating: r.starRating, date: r.createTime || r.createdAt }))
  ].filter(r => r.rating);

  const totalCount = allRatings.length;
  const avgRating = totalCount > 0
    ? allRatings.reduce((s, r) => s + r.rating, 0) / totalCount
    : 0;

  const recentActivity = allRatings.filter(r => r.date && new Date(r.date) > thirtyDaysAgo).length;
  const velocityTotal = allRatings.filter(r => r.date && new Date(r.date) > ninetyDaysAgo).length;
  const weeklyVelocity = velocityTotal / 13;

  // Score breakdown (25pts each)
  const reviewCountScore = totalCount >= 100 ? 25 : totalCount >= 50 ? 20 : totalCount >= 20 ? 15 : totalCount >= 10 ? 10 : totalCount;
  const ratingScore = Math.round((avgRating / 5) * 25);
  const activityScore = recentActivity >= 10 ? 25 : recentActivity >= 5 ? 20 : recentActivity >= 2 ? 15 : recentActivity >= 1 ? 10 : 0;
  const velocityScore = weeklyVelocity >= 5 ? 25 : weeklyVelocity >= 3 ? 20 : weeklyVelocity >= 1 ? 15 : weeklyVelocity > 0 ? 10 : 0;

  const totalScore = reviewCountScore + ratingScore + activityScore + velocityScore;

  // Extract top keywords from internal reviews
  const allText = internalReviews
    .map(r => (r.reviewText || '') + ' ' + (r.feedbackText || ''))
    .join(' ').toLowerCase();

  const stopwords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'is', 'was', 'are', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'shall', 'can', 'i', 'we', 'you', 'they', 'he', 'she', 'it', 'this', 'that', 'my', 'our', 'your', 'their', 'very', 'so', 'just', 'not', 'no', 'yes']);
  const wordFreq = {};
  allText.split(/\W+/).filter(w => w.length > 3 && !stopwords.has(w)).forEach(w => {
    wordFreq[w] = (wordFreq[w] || 0) + 1;
  });
  const topKeywords = Object.entries(wordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word, count]) => ({ word, count }));

  // Monthly trend (last 12 months)
  const monthlyTrend = await Review.aggregate([
    { $match: { businessId, createdAt: { $gte: new Date(now.getFullYear(), now.getMonth() - 11, 1) } } },
    { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 }, avgRating: { $avg: '$rating' } } },
    { $sort: { '_id.year': 1, '_id.month': 1 } }
  ]);

  // Recommendations
  const recommendations = [];
  if (reviewCountScore < 15) recommendations.push({ priority: 'high', icon: '⭐', title: 'Get More Reviews', description: 'You need more reviews. Share your QR code actively with customers.' });
  if (ratingScore < 20) recommendations.push({ priority: 'high', icon: '📈', title: 'Improve Average Rating', description: 'Your average rating is below 4. Address negative feedback promptly.' });
  if (activityScore < 15) recommendations.push({ priority: 'medium', icon: '🔄', title: 'Increase Review Frequency', description: 'No recent reviews in 30 days. Run a review campaign.' });
  if (velocityScore < 15) recommendations.push({ priority: 'medium', icon: '🚀', title: 'Boost Review Velocity', description: 'Reviews are coming in slowly. Set up QR codes at checkout.' });
  if (recommendations.length === 0) recommendations.push({ priority: 'low', icon: '✅', title: 'Maintain Momentum', description: 'Great work! Keep collecting reviews consistently every month.' });

  return {
    totalScore,
    scoreBreakdown: { reviewCount: reviewCountScore, avgRating: ratingScore, recentActivity: activityScore, velocity: velocityScore },
    metrics: { totalReviews: totalCount, avgRating: Math.round(avgRating * 10) / 10, recentReviews30d: recentActivity, weeklyVelocity: Math.round(weeklyVelocity * 10) / 10 },
    topKeywords,
    monthlyTrend,
    recommendations
  };
}

module.exports = { calculateSeoScore };
