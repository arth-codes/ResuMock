const mongoose = require('mongoose');
const { Schema } = mongoose;

const answerSchema = new Schema({
  questionId: { type: Schema.Types.ObjectId, ref: 'Question', required: true, unique: true },
  sessionId: { type: Schema.Types.ObjectId, ref: 'InterviewSession', required: true },
  submittedText: { type: String },
  judge0Result: { type: Object },
  timeSpentSeconds: { type: Number },
  pasteFlag: { type: Boolean, default: false },
  navigationLog: [{ type: Date }],
});

module.exports = mongoose.model('Answer', answerSchema);
