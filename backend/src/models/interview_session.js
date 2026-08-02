const mongoose = require('mongoose');
const { Schema } = mongoose;

const interviewSessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  resumeId: { type: Schema.Types.ObjectId, ref: 'Resume', required: true },
  role: { type: String, required: true },
  targetCompany: { type: String },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
  status: { type: String, enum: ['in-progress', 'completed'], default: 'in-progress' },
  startedAt: { type: Date },
  submittedAt: { type: Date },
  totalTimeSeconds: { type: Number },
});

module.exports = mongoose.model('InterviewSession', interviewSessionSchema);
