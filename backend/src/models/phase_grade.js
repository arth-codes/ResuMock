const mongoose = require('mongoose');
const { Schema } = mongoose;

const phaseGradeSchema = new Schema({
  sessionId: { type: Schema.Types.ObjectId, ref: 'InterviewSession', required: true },
  phase: { type: String, enum: ['dsa', 'project', 'culture-fit'], required: true },
  questionScores: [{
    questionId: { type: Schema.Types.ObjectId, ref: 'Question' },
    score: { type: Number },
    feedback: { type: String },
    testCasesPassed: { type: Number },
  }],
  gradedAt: { type: Date },
});

// Compound unique index (sessionId, phase)
phaseGradeSchema.index({ sessionId: 1, phase: 1 }, { unique: true });

module.exports = mongoose.model('PhaseGrade', phaseGradeSchema);
