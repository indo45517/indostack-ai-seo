const mongoose = require('mongoose');
const crypto = require('crypto');

const businessSchema = new mongoose.Schema({
  businessId: {
    type: String,
    unique: true,
    default: () => crypto.randomBytes(4).toString('hex')
  },

  // ===== BASIC INFO =====
  name: { type: String, required: true },
  slug: { type: String, unique: true, sparse: true },
  industry: { type: String, default: 'other' },
  description: { type: String, default: '' },

  // ===== NAP (Name, Address, Phone) =====
  nap: {
    businessName: String,
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: { type: String, default: 'India' }
    },
    phone: String,
    email: String,
    website: String
  },

  // ===== GOOGLE BUSINESS PROFILE =====
  google: {
    placeId: { type: String, required: true },
    reviewUrl: String,
    accountId: String,
    locationId: String,
    mapsUrl: String,
    profileConnected: { type: Boolean, default: false },
    lastSyncedAt: Date
  },

  // ===== BACKWARD COMPAT (old fields still used by QR routes) =====
  googlePlaceId: { type: String },
  googleReviewUrl: { type: String, default: '' },
  logo: String,
  primaryColor: { type: String, default: '#4F46E5' },
  aiContext: { type: String, default: '' },
  aiKeywords: { type: [String], default: [] },

  // ===== SOCIAL PROFILES =====
  socials: {
    facebook: String,
    instagram: String,
    twitter: String,
    linkedin: String,
    youtube: String
  },

  // ===== SERVICES & CATEGORIES =====
  categories: {
    primary: String,
    secondary: [String]
  },
  services: [String],
  serviceAreas: [String],
  targetKeywords: [String],

  // ===== BRANDING =====
  branding: {
    logo: String,
    primaryColor: { type: String, default: '#4F46E5' },
    coverPhoto: String
  },

  // ===== AI REVIEW CONFIG =====
  ai: {
    context: { type: String, default: '' },
    keywords: { type: [String], default: [] }
  },

  // ===== OPERATIONS =====
  hours: {
    monday: String,
    tuesday: String,
    wednesday: String,
    thursday: String,
    friday: String,
    saturday: String,
    sunday: String
  },

  // ===== TEAM =====
  assignedManager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  clientUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // ===== SUBSCRIPTION =====
  subscription: {
    plan: { type: String, enum: ['starter', 'pro', 'enterprise'], default: 'starter' },
    startDate: Date,
    renewalDate: Date,
    monthlyFee: Number
  },

  // ===== CREDENTIALS VAULT =====
  credentials: [{
    platform: String,
    username: String,
    password: String,
    url: String,
    notes: String,
    addedAt: { type: Date, default: Date.now }
  }],

  // ===== STATUS =====
  onboardingCompleted: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  deactivatedAt: Date
}, { timestamps: true });

businessSchema.pre('validate', function (next) {
  // Support both old (googlePlaceId) and new (google.placeId) field
  const placeId = this.google?.placeId || this.googlePlaceId;
  if (placeId) {
    const url = `https://search.google.com/local/writereview?placeid=${placeId}`;
    // Ensure google sub-document is populated
    if (!this.google) this.google = {};
    this.google.placeId = placeId;
    this.google.reviewUrl = url;
    this.googleReviewUrl = url;
    this.googlePlaceId = placeId;
  }
  if (this.isModified('name') && !this.slug) {
    this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }
  next();
});

module.exports = mongoose.model('Business', businessSchema);
