const mongoose = require('mongoose');
const { Schema } = mongoose;

const questionSchema = new Schema({
  sessionId: { type: Schema.Types.ObjectId, ref: 'InterviewSession', required: true },
  phase: { type: String, enum: ['dsa', 'project', 'culture-fit'], required: true },
  order: { type: Number },
  questionText: { type: String, required: true },
  rubric: { type: String },
  testCases: [new Schema({
    input: { type: String, default: '' },
    expectedOutput: { type: String, default: '' },
  }, { _id: false })],
});

module.exports = mongoose.model('Question', questionSchema);
