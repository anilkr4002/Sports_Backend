const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, sparse: true, lowercase: true, trim: true },
  phone: { type: String, sparse: true, trim: true },
  password: { type: String },
  role: { type: String, enum: ['viewer', 'editor', 'owner'], default: 'viewer' },
  avatar: { type: String },
  isActive: { type: Boolean, default: true },
  googleId: { type: String, sparse: true },
  emailVerified: { type: Boolean, default: false },
  lastLogin: { type: Date },
  collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function(password) {
  return await bcrypt.compare(password, this.password);
};

userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ phone: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('User', userSchema);
