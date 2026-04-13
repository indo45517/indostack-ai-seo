const mongoose = require('mongoose');
const crypto = require('crypto');

const businessSchema = new mongoose.Schema({
  // Unique short ID used in URLs
  businessId: {
    type: String,
    unique: true,
    default: () => crypto.randomBytes(4).toString('hex') // e.g., "a3f2b1c9"
  },

  // Basic info
  name: { type: String, required: true },
  industry: {
    type: String,
    default: 'business' // restaurant, salon, clinic, etc.
  },

  // THE key field — their Google review URL
  googleReviewUrl: {
    type: String,
     default: ''
    // Format: https://search.google.com/local/writereview?placeid=XXXXX
  },

  // Google Place ID (to generate the URL)
  googlePlaceId: {
    type: String,
    required: true
  },

  // Branding
  logo: String,
  primaryColor: { type: String, default: '#4F46E5' },

  // AI review context — helps generate better reviews
  aiContext: {
    type: String,
    default: ''
    // e.g., "Family Italian restaurant known for wood-fired pizza"
  },
  aiKeywords: {
    type: [String],
    default: []
    // e.g., ["pizza", "pasta", "cozy atmosphere", "friendly staff"]
  },

  isActive: { type: Boolean, default: true },
  deactivatedAt: { type: Date, default: null }
}, { timestamps: true });

// Auto-generate Google Review URL from Place ID
businessSchema.pre('validate', function (next) {
  if (this.googlePlaceId) {
    this.googleReviewUrl =
      `https://search.google.com/local/writereview?placeid=${this.googlePlaceId}`;
  }
  next();
});

module.exports = mongoose.model('Business', businessSchema);
