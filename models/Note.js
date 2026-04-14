const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  businessId: { type: String, required: true, index: true },

  content: { type: String, required: true },
  type: {
    type: String,
    enum: ['general', 'update', 'issue', 'milestone', 'client_request', 'internal'],
    default: 'general'
  },

  visibleToClient: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  attachments: [{
    name: String,
    url: String,
    type: String
  }],

  isPinned: { type: Boolean, default: false }
}, { timestamps: true });

noteSchema.index({ businessId: 1, createdAt: -1 });

module.exports = mongoose.model('Note', noteSchema);
