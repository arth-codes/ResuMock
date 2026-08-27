const mongoose = require('mongoose');
const { Schema } = mongoose;

const reportSchema = new Schema({
  sessionId: { type: Schema.Types.ObjectId, ref: 'InterviewSession', required: true, unique: true },
  overallScore: { type: Number },
  performanceRating: { type: String },
  summaryText: { type: String },
  swotSummary: { type: Object },
  perQuestionBreakdown: { type: [Object] },
  integrityFlags: { type: [Object] },
  generatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Report', reportSchema);
