const mongoose = require('mongoose');

const boardSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true },
  description: { type: String },
  cover: { type: String },
  isSecret: { type: Boolean, default: false },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  pins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Pin' }],
  sections: [{
    name: { type: String },
    pins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Pin' }]
  }],
  collaborators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

module.exports = mongoose.model('Board', boardSchema);
