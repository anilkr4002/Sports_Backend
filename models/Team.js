const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  playerId: { type: String },
  name: { type: String, required: true },
  photo: { type: String },
  serialNo: { type: Number },
  data: { type: Map, of: String },
});

const teamSchema = new mongoose.Schema({
  year: { type: Number, required: true },
  collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true },
  name: { type: String, required: true },
  logo: { type: String },
  captainName: { type: String },
  captainPhoto: { type: String },
  players: [playerSchema],
  columns: [{ type: String }],
  totalPoints: { type: Number, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

teamSchema.index({ year: 1, collegeId: 1, name: 1 });

module.exports = mongoose.model('Team', teamSchema);
