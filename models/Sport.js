const mongoose = require('mongoose');

const valuablePlayerSchema = new mongoose.Schema({
  playerId: { type: String },
  playerName: { type: String, required: true },
  teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
  teamName: { type: String },
  points: { type: Number, default: 0 },
  photo: { type: String },
});

const teamPointSchema = new mongoose.Schema({
  teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
  teamName: { type: String },
  points: { type: Number, default: 0 },
  rank: { type: Number },
});

const sportSchema = new mongoose.Schema({
  year: { type: Number, required: true },
  collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true },
  name: { type: String, required: true },
  icon: { type: String, default: '🏆' },
  description: { type: String },
  teamResults: [teamPointSchema],
  valuablePlayers: [valuablePlayerSchema],
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

sportSchema.index({ year: 1, collegeId: 1 });

module.exports = mongoose.model('Sport', sportSchema);
