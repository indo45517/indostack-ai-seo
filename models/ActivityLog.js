const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business' },
  businessId: String,
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  action: { type: String, required: true },

  category: {
    type: String,
    enum: ['task', 'citation', 'backlink', 'content', 'review', 'report', 'settings', 'auth', 'system']
  },

  details: String,
  metadata: mongoose.Schema.Types.Mixed,

  ipAddress: String
}, { timestamps: true });

activityLogSchema.index({ businessId: 1, createdAt: -1 });
activityLogSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
