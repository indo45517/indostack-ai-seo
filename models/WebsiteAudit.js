const mongoose = require('mongoose');

const websiteAuditSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  businessId: { type: String, required: true, index: true },

  websiteUrl: String,

  technical: {
    domainActive: { done: Boolean, notes: String },
    sslInstalled: { done: Boolean, notes: String },
    mobileResponsive: { done: Boolean, notes: String },
    sitemapSubmitted: { done: Boolean, url: String },
    robotsTxt: { done: Boolean, notes: String },
    pagesIndexed: { done: Boolean, count: Number },
    canonicalTags: { done: Boolean, notes: String },
    page404Custom: { done: Boolean, notes: String },
    redirectsSetup: { done: Boolean, notes: String },
    imageOptimization: { done: Boolean, notes: String },
    coreWebVitals: {
      done: Boolean,
      lcp: String,
      fid: String,
      cls: String
    },
    pageSpeedMobile: { score: Number, notes: String },
    pageSpeedDesktop: { score: Number, notes: String }
  },

  onPage: {
    titleTags: { done: Boolean, notes: String },
    metaDescriptions: { done: Boolean, notes: String },
    h1h2Structure: { done: Boolean, notes: String },
    localKeywords: { done: Boolean, keywords: [String] },
    servicePages: { done: Boolean, count: Number },
    locationPages: { done: Boolean, count: Number },
    schemaMarkup: { done: Boolean, types: [String] },
    contactPage: { done: Boolean, notes: String },
    aboutPage: { done: Boolean, notes: String },
    faqPage: { done: Boolean, notes: String },
    testimonialPage: { done: Boolean, notes: String },
    internalLinks: { done: Boolean, notes: String },
    ctaButtons: { done: Boolean, notes: String }
  },

  analytics: {
    gscConnected: { done: Boolean, propertyUrl: String },
    ga4Connected: { done: Boolean, measurementId: String },
    bingWebmaster: { done: Boolean, notes: String },
    conversionEvents: { done: Boolean, events: [String] },
    goalTracking: { done: Boolean, notes: String }
  },

  overallScore: { type: Number, default: 0 },
  lastAuditDate: Date,
  auditedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: String
}, { timestamps: true });

module.exports = mongoose.model('WebsiteAudit', websiteAuditSchema);
