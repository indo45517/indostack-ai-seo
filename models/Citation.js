const mongoose = require('mongoose');

const citationSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  businessId: { type: String, required: true, index: true },

  platform: { type: String, required: true },

  listingUrl: String,
  status: {
    type: String,
    enum: ['not_started', 'created', 'claimed', 'optimized', 'verified', 'issues'],
    default: 'not_started'
  },

  details: {
    nameCorrect: { type: Boolean, default: false },
    addressCorrect: { type: Boolean, default: false },
    phoneCorrect: { type: Boolean, default: false },
    websiteAdded: { type: Boolean, default: false },
    photosUploaded: { type: Boolean, default: false },
    descriptionAdded: { type: Boolean, default: false },
    servicesAdded: { type: Boolean, default: false },
    hoursAdded: { type: Boolean, default: false },
    categoriesSet: { type: Boolean, default: false },
    reviewsEnabled: { type: Boolean, default: false }
  },

  napConsistent: { type: Boolean, default: false },
  napNotes: String,

  loginEmail: String,
  loginNotes: String,

  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lastChecked: Date,
  lastUpdated: Date,
  notes: String
}, { timestamps: true });

module.exports = mongoose.model('Citation', citationSchema);
