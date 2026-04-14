const mongoose = require('mongoose');

const googleReviewSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  businessId: { type: String, required: true, index: true },

  googleReviewId: { type: String, unique: true, sparse: true },
  reviewer: {
    displayName: String,
    profilePhotoUrl: String,
    isAnonymous: { type: Boolean, default: false }
  },
  starRating: { type: Number, min: 1, max: 5 },
  comment: { type: String, default: '' },
  createTime: Date,
  updateTime: Date,

  reply: {
    comment: String,
    updateTime: Date
  },

  source: {
    type: String,
    enum: ['google_api', 'manual', 'qr_redirect'],
    default: 'google_api'
  },
  syncedAt: { type: Date, default: Date.now },
  sentiment: {
    type: String,
    enum: ['positive', 'neutral', 'negative', 'unknown'],
    default: 'unknown'
  }
}, { timestamps: true });

googleReviewSchema.index({ businessId: 1, createTime: -1 });

module.exports = mongoose.model('GoogleReview', googleReviewSchema);
