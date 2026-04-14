const mongoose = require('mongoose');

const contentSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  businessId: { type: String, required: true, index: true },

  type: {
    type: String,
    enum: ['blog_post', 'service_page', 'location_page', 'gbp_post', 'social_post', 'faq', 'case_study', 'press_release'],
    required: true
  },

  title: { type: String, required: true },
  description: String,
  url: String,
  targetKeyword: String,
  secondaryKeywords: [String],

  status: {
    type: String,
    enum: ['idea', 'draft', 'review', 'published', 'updated', 'archived'],
    default: 'idea'
  },

  publishedAt: Date,
  publishedOn: String,

  views: Number,
  clicks: Number,

  writtenBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  notes: String
}, { timestamps: true });

module.exports = mongoose.model('Content', contentSchema);
