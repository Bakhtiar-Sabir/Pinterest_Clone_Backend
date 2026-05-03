const mongoose = require('mongoose');

const pinSchema = new mongoose.Schema({
  title: { type: String },
  description: { type: String },
  imageUrl: { type: String, required: true },
  destinationUrl: { type: String },
  tags: [{ type: String }],
  category: { type: String },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  saves: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

// Indexes for search
pinSchema.index({ title: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Pin', pinSchema);
