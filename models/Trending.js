const mongoose = require('mongoose');

const trendingSchema = new mongoose.Schema({
  year: { type: Number, required: true },
  collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true },
  title: { type: String, required: true },
  description: { type: String },
  type: { type: String, enum: ['image', 'video'], required: true },
  url: { type: String, required: true },
  fileSize: { type: Number },
  views: { type: Number, default: 0 },
  likes: { type: Number, default: 0 },
  tags: [{ type: String }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

trendingSchema.index({ year: 1, collegeId: 1, createdAt: -1 });

module.exports = mongoose.model('Trending', trendingSchema);
