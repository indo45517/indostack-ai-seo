const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  name: { type: String, required: true, trim: true },
  phone: { type: String, default: '' },

  role: {
    type: String,
    enum: ['super_admin', 'seo_manager', 'client'],
    default: 'client'
  },

  // For seo_manager: which businesses they manage
  // For client: their single business
  assignedBusinesses: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business'
  }],

  // Primary business (for clients)
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', default: null },
  businessId: { type: String, default: null },

  // Google OAuth tokens (for manager account)
  googleTokens: {
    accessToken: String,
    refreshToken: String,
    expiryDate: Date
  },

  isActive: { type: Boolean, default: true },
  lastLogin: Date,
  loginCount: { type: Number, default: 0 },
  inviteToken: String,
  inviteExpiry: Date
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.googleTokens;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
