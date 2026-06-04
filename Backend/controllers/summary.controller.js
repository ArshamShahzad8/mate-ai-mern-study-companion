const Summary = require('../models/Summary.model');
const Subject = require('../models/Subject.model');
const Note = require('../models/Note.model');
const { AppError } = require('../middleware/errorHandler');
const { generateJson } = require('../services/ai.service');
const { buildSummaryPrompt } = require('../utils/aiPrompts');
const { requireArray, requireObject } = require('../utils/json.utils');

const cleanText = (value, fallback = '') => String(value || fallback).trim();

const normalizeSummary = (payload, subjectName) => {
  const root = requireObject(payload, 'Summary response');
  const importantTerms = Array.isArray(root.importantTerms) ? root.importantTerms : [];

  const summary = {
    title: cleanText(root.title, `${subjectName} Summary`),
    overview: cleanText(root.overview),
    keyPoints: requireArray(root.keyPoints, 'keyPoints').map((point) => cleanText(point)).filter(Boolean),
    importantTerms: importantTerms
      .map((term) => ({
        term: cleanText(term?.term),
        definition: cleanText(term?.definition)
      }))
      .filter((term) => term.term && term.definition),
    revisionQuestions: (Array.isArray(root.revisionQuestions) ? root.revisionQuestions : [])
      .map((question) => cleanText(question))
      .filter(Boolean)
  };

  if (!summary.overview || summary.keyPoints.length === 0) {
    throw new AppError('AI returned an incomplete summary.', 502, 'AI_INVALID_RESPONSE');
  }

  return summary;
};

const loadSubjectForUser = async (subjectId, userId) => {
  const subject = await Subject.findById(subjectId);
  if (!subject) throw new AppError('Subject not found.', 404, 'NOT_FOUND');
  if (subject.userId.toString() !== userId) {
    throw new AppError('Access forbidden.', 403, 'FORBIDDEN');
  }
  return subject;
};

const generateSummary = async (req, res, next) => {
  try {
    const { subjectId, noteId, style = 'student revision' } = req.body;
    if (!subjectId) return next(new AppError('subjectId is required.', 400, 'VALIDATION_ERROR'));

    const subject = await loadSubjectForUser(subjectId, req.user.userId);
    const noteFilter = {
      subjectId,
      userId: req.user.userId,
      status: 'ready',
      extractedText: { $ne: null }
    };
    if (noteId) noteFilter._id = noteId;

    const readyNotes = await Note.find(noteFilter)
      .sort({ updatedAt: -1 })
      .limit(noteId ? 1 : 8)
      .select('title extractedText');

    if (readyNotes.length === 0) {
      return next(new AppError('No ready notes available to summarize.', 422, 'NO_CONTENT'));
    }

    const aiResult = await generateJson({
      prompt: buildSummaryPrompt({
        subjectName: subject.name,
        notes: readyNotes,
        style
      }),
      generationConfig: {
        temperature: 0.25
      }
    });

    const normalized = normalizeSummary(aiResult.data, subject.name);
    const summary = await Summary.create({
      userId: req.user.userId,
      subjectId,
      noteId: noteId || null,
      ...normalized
    });

    res.status(201).json({
      id: summary._id,
      subjectId: summary.subjectId,
      subjectName: subject.name,
      noteId: summary.noteId,
      title: summary.title,
      overview: summary.overview,
      keyPoints: summary.keyPoints,
      importantTerms: summary.importantTerms,
      revisionQuestions: summary.revisionQuestions,
      createdAt: summary.createdAt
    });
  } catch (err) {
    next(err);
  }
};

const listSummaries = async (req, res, next) => {
  try {
    const { subjectId, noteId } = req.query;
    const filter = { userId: req.user.userId };
    if (subjectId) filter.subjectId = subjectId;
    if (noteId) filter.noteId = noteId;

    const summaries = await Summary.find(filter)
      .populate('subjectId', 'name')
      .populate('noteId', 'title')
      .sort('-createdAt')
      .limit(50);

    res.status(200).json({
      summaries: summaries.map((summary) => ({
        id: summary._id,
        subjectId: summary.subjectId?._id || summary.subjectId,
        subjectName: summary.subjectId?.name || 'Subject',
        noteId: summary.noteId?._id || summary.noteId,
        noteTitle: summary.noteId?.title || '',
        title: summary.title,
        overview: summary.overview,
        keyPoints: summary.keyPoints,
        importantTerms: summary.importantTerms,
        revisionQuestions: summary.revisionQuestions,
        createdAt: summary.createdAt
      }))
    });
  } catch (err) {
    next(err);
  }
};

const getSummary = async (req, res, next) => {
  try {
    const summary = req.resource;
    res.status(200).json({
      id: summary._id,
      subjectId: summary.subjectId,
      noteId: summary.noteId,
      title: summary.title,
      overview: summary.overview,
      keyPoints: summary.keyPoints,
      importantTerms: summary.importantTerms,
      revisionQuestions: summary.revisionQuestions,
      createdAt: summary.createdAt
    });
  } catch (err) {
    next(err);
  }
};

const deleteSummary = async (req, res, next) => {
  try {
    await req.resource.deleteOne();
    res.status(200).json({ success: true, message: 'Summary deleted.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { deleteSummary, generateSummary, getSummary, listSummaries };
