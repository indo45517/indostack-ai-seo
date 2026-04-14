const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business',
    required: true
  },
  businessId: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['weekly', 'monthly', 'custom'],
    default: 'weekly'
  },
  dateRange: {
    from: Date,
    to: Date
  },
  data: {
    totalScans: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
    filteredCount: { type: Number, default: 0 },
    publishedCount: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
    ratingDistribution: {
      type: Map,
      of: Number,
      default: () => new Map([['1', 0], ['2', 0], ['3', 0], ['4', 0], ['5', 0]])
    },
    topKeywords: [String],
    seoScore: { type: Number, default: 0 },
    reviewVelocity: { type: Number, default: 0 }
  },
  pdfUrl: String,
  generatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
