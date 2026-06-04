const mongoose = require('mongoose');

const quizAttemptItemSchema = new mongoose.Schema({
  questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
  type: { type: String, enum: ['mcq', 'true_false', 'short_answer'], required: true },
  question: { type: String, required: true },
  userAnswer: { type: String, default: '' },
  correctAnswer: { type: String, required: true },
  explanation: { type: String, default: '' },
  correct: { type: Boolean, required: true }
}, { _id: false });

const quizAttemptSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
  quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
  score: { type: Number, required: true },
  total: { type: Number, required: true },
  percent: { type: Number, required: true },
  items: [quizAttemptItemSchema]
}, { timestamps: true });

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
