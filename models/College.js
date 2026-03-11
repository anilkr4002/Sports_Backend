const mongoose = require('mongoose');
const crypto = require('crypto');

const collegeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  collegeId: { 
    type: String, 
    unique: true, 
    uppercase: true,
    trim: true,
  },
  address: { type: String },
  logo: { type: String },
  isActive: { type: Boolean, default: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// Auto-generate 6-digit alphanumeric ID
collegeSchema.pre('save', async function(next) {
  if (!this.collegeId) {
    let id, exists;
    do {
      id = crypto.randomBytes(3).toString('hex').toUpperCase(); // 6 hex chars
      exists = await mongoose.model('College').findOne({ collegeId: id });
    } while (exists);
    this.collegeId = id;
  }
  next();
});

module.exports = mongoose.model('College', collegeSchema);
