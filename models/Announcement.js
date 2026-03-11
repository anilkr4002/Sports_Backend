const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema({
  year: { type: Number, required: true },
  collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true },
  title: { type: String, required: true },
  content: { type: String, required: true },
  venue: { type: String },
  eventDate: { type: Date },
  type: { type: String, enum: ['announcement', 'event', 'result', 'general'], default: 'general' },
  isPinned: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

announcementSchema.index({ year: 1, collegeId: 1, createdAt: -1 });

module.exports = mongoose.model('Announcement', announcementSchema);
