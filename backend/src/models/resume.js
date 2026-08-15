const mongoose = require('mongoose');
const { Schema } = mongoose;

const resumeSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  fileName: { type: String, required: true },
  cloudinaryUrl: { type: String, required: true },
  cloudinaryPublicId: { type: String },
  parsedData: { type: Object },
  uploadedAt: { type: Date, default: Date.now },
});

// Index for fast retrieval per user
resumeSchema.index({ userId: 1, uploadedAt: -1 });

module.exports = mongoose.model('Resume', resumeSchema);
