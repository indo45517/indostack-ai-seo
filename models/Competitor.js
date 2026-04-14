const mongoose = require('mongoose');

const competitorSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  businessId: { type: String, required: true, index: true },

  name: { type: String, required: true },
  website: String,
  googlePlaceId: String,
  gbpUrl: String,
  mapsUrl: String,

  metrics: {
    reviewCount: Number,
    avgRating: Number,
    categories: [String],
    lastUpdated: Date
  },

  targetKeywords: [{
    keyword: String,
    ourRank: Number,
    theirRank: Number,
    lastChecked: Date
  }],

  notes: String,
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Competitor', competitorSchema);
