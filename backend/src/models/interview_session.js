const mongoose = require('mongoose');
const { Schema } = mongoose;

const interviewSessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  resumeId: { type: Schema.Types.ObjectId, ref: 'Resume', required: true },
  role: { type: String, required: true },
  targetCompany: { type: String },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
  // 'active' is the live test state; 'submitted'/'expired' are terminal — no further edits allowed
  status: { type: String, enum: ['in-progress', 'completed', 'active', 'submitted', 'expired'], default: 'in-progress' },
  startedAt: { type: Date },
  submittedAt: { type: Date },
  totalTimeSeconds: { type: Number },
  durationMinutes: { type: Number },
  lastSavedAt: { type: Date },
});

module.exports = mongoose.model('InterviewSession', interviewSessionSchema);
