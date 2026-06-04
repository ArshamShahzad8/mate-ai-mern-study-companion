const mongoose = require('mongoose');

const importantTermSchema = new mongoose.Schema({
  term: { type: String, required: true },
  definition: { type: String, required: true }
}, { _id: false });

const summarySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
  noteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Note', default: null, index: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  overview: { type: String, required: true },
  keyPoints: [{ type: String }],
  importantTerms: [importantTermSchema],
  revisionQuestions: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('Summary', summarySchema);
