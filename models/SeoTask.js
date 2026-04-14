const mongoose = require('mongoose');

const seoTaskSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  businessId: { type: String, required: true, index: true },

  category: {
    type: String,
    required: true,
    enum: ['onboarding', 'gbp', 'website', 'citations', 'backlinks', 'content', 'technical', 'social', 'review', 'reporting']
  },
  subcategory: String,

  taskName: { type: String, required: true },
  description: String,

  status: {
    type: String,
    enum: ['pending', 'in_progress', 'done', 'blocked', 'not_applicable'],
    default: 'pending'
  },

  priority: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low'],
    default: 'medium'
  },

  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  dueDate: Date,
  startedAt: Date,
  completedAt: Date,

  proofUrl: String,
  proofNotes: String,

  isRecurring: { type: Boolean, default: false },
  recurringFrequency: {
    type: String,
    enum: ['daily', 'weekly', 'biweekly', 'monthly', 'quarterly'],
    default: 'monthly'
  },
  lastRecurrence: Date,
  nextRecurrence: Date,

  visibleToClient: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },

  isFromTemplate: { type: Boolean, default: false },
  templateId: String
}, { timestamps: true });

seoTaskSchema.index({ businessId: 1, category: 1, status: 1 });
seoTaskSchema.index({ assignedTo: 1, status: 1 });

module.exports = mongoose.model('SeoTask', seoTaskSchema);
