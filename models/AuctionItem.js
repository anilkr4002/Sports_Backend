const mongoose = require('mongoose');

const auctionItemSchema = new mongoose.Schema({
  year: { type: Number, required: true },
  collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true },
  serialNo: { type: Number },
  data: { type: Map, of: String },
  columns: [{ type: String }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

auctionItemSchema.index({ year: 1, collegeId: 1, serialNo: 1 });

module.exports = mongoose.model('AuctionItem', auctionItemSchema);
