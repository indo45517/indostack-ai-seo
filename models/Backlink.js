const mongoose = require('mongoose');

const backlinkSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  businessId: { type: String, required: true, index: true },

  sourceName: { type: String, required: true },
  sourceUrl: { type: String, required: true },
  targetUrl: String,

  anchorText: String,

  type: {
    type: String,
    enum: ['citation', 'guest_post', 'directory', 'social', 'web2.0', 'press', 'partner', 'forum', 'comment', 'other'],
    default: 'directory'
  },

  status: {
    type: String,
    enum: ['planned', 'outreach', 'pending', 'live', 'lost', 'rejected'],
    default: 'planned'
  },

  domainAuthority: Number,
  domainRating: Number,
  isDoFollow: { type: Boolean, default: true },
  isIndexed: { type: Boolean, default: false },

  dateBuilt: Date,
  dateVerified: Date,
  lastChecked: Date,

  builtBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: String,
  cost: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Backlink', backlinkSchema);
