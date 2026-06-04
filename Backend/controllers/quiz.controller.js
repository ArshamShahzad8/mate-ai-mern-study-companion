const Quiz = require('../models/Quiz.model');
const QuizAttempt = require('../models/QuizAttempt.model');
const Subject = require('../models/Subject.model');
const Note = require('../models/Note.model');
const { AppError } = require('../middleware/errorHandler');
const { generateJson } = require('../services/ai.service');
const { buildQuizPrompt } = require('../utils/aiPrompts');
const { requireArray, requireObject } = require('../utils/json.utils');

const ALLOWED_TYPES = ['mcq', 'true_false', 'short_answer'];
const ALLOWED_DIFFICULTIES = ['easy', 'medium', 'hard'];

const cleanText = (value, fallback = '') => String(value || fallback).trim();

const normalizeQuestionTypes = (questionTypes) => {
  if (!Array.isArray(questionTypes) || questionTypes.length === 0) {
    return ['mcq', 'true_false'];
  }

  const cleanTypes = questionTypes
    .map((type) => String(type || '').trim())
    .filter((type) => ALLOWED_TYPES.includes(type));

  return cleanTypes.length ? [...new Set(cleanTypes)] : ['mcq', 'true_false'];
};

const normalizeQuizQuestions = (payload, questionCount, questionTypes) => {
  const root = requireObject(payload, 'Quiz response');
  const rawQuestions = requireArray(root.questions, 'questions');

  const questions = rawQuestions.slice(0, questionCount).map((rawQuestion, index) => {
    const question = requireObject(rawQuestion, `questions[${index}]`);
    const requestedType = questionTypes[index % questionTypes.length];
    const type = ALLOWED_TYPES.includes(question.type) ? question.type : requestedType;

    const normalized = {
      type,
      question: cleanText(question.question, `Question ${index + 1}`),
      options: Array.isArray(question.options) ? question.options.map((option) => cleanText(option)).filter(Boolean) : [],
      correctAnswer: cleanText(question.correctAnswer),
      explanation: cleanText(question.explanation)
    };

    if (type === 'mcq') {
      normalized.options = normalized.options.slice(0, 4);
      if (normalized.options.length < 2) {
        throw new AppError('AI returned an invalid MCQ question.', 502, 'AI_INVALID_RESPONSE', { index });
      }
      if (!normalized.correctAnswer || !normalized.options.includes(normalized.correctAnswer)) {
        normalized.correctAnswer = normalized.options[0];
      }
    }

    if (type === 'true_false') {
      normalized.options = ['True', 'False'];
      normalized.correctAnswer = /^false$/i.test(normalized.correctAnswer) ? 'False' : 'True';
    }

    if (type === 'short_answer') {
      normalized.options = [];
      if (!normalized.correctAnswer) {
        throw new AppError('AI returned a short-answer question without an answer.', 502, 'AI_INVALID_RESPONSE', { index });
      }
    }

    if (!normalized.question || !normalized.correctAnswer) {
      throw new AppError('AI returned an incomplete quiz question.', 502, 'AI_INVALID_RESPONSE', { index });
    }

    return normalized;
  });

  if (questions.length === 0) {
    throw new AppError('AI did not return quiz questions.', 502, 'AI_INVALID_RESPONSE');
  }

  return questions;
};

const generateQuiz = async (req, res, next) => {
  try {
    const {
      subjectId,
      noteId,
      questionCount = 10,
      difficulty = 'medium',
      questionTypes
    } = req.body;

    const finalQuestionCount = Number(questionCount);
    if (finalQuestionCount < 1 || finalQuestionCount > 30) {
      return next(new AppError('questionCount must be between 1 and 30.', 400, 'VALIDATION_ERROR'));
    }
    if (!ALLOWED_DIFFICULTIES.includes(difficulty)) {
      return next(new AppError('difficulty must be easy, medium, or hard.', 400, 'VALIDATION_ERROR'));
    }

    const subject = await Subject.findById(subjectId);
    if (!subject) return next(new AppError('Subject not found.', 404, 'NOT_FOUND'));
    if (subject.userId.toString() !== req.user.userId) {
      return next(new AppError('Access forbidden.', 403, 'FORBIDDEN'));
    }

    const noteFilter = { subjectId, userId: req.user.userId, status: 'ready' };
    if (noteId) noteFilter._id = noteId;

    const readyNotes = await Note.find(noteFilter)
      .sort({ updatedAt: -1 })
      .limit(noteId ? 1 : 8)
      .select('title extractedText');

    if (readyNotes.length === 0) {
      return next(new AppError('No ready notes available to generate a quiz from.', 422, 'NO_CONTENT'));
    }

    const finalQuestionTypes = normalizeQuestionTypes(questionTypes);
    const prompt = buildQuizPrompt({
      subjectName: subject.name,
      notes: readyNotes,
      questionCount: finalQuestionCount,
      difficulty,
      questionTypes: finalQuestionTypes
    });

    const aiResult = await generateJson({
      prompt,
      generationConfig: {
        temperature: 0.25
      }
    });
    const questions = normalizeQuizQuestions(aiResult.data, finalQuestionCount, finalQuestionTypes);

    const quiz = await Quiz.create({
      userId: req.user.userId,
      subjectId,
      title: `${subject.name} Quiz - ${difficulty}`,
      questions
    });

    res.status(201).json({
      quizId: quiz._id,
      title: quiz.title,
      questions: quiz.questions.map((question) => ({
        id: question._id,
        type: question.type,
        question: question.question,
        options: question.options
      }))
    });
  } catch (err) {
    next(err);
  }
};

const submitAttempt = async (req, res, next) => {
  try {
    const quiz = req.resource;

    if (quiz.submitted) {
      return next(new AppError('Quiz already submitted.', 409, 'ALREADY_SUBMITTED'));
    }

    const { answers } = req.body;
    if (!answers || answers.length !== quiz.questions.length) {
      return next(new AppError('Answer count does not match question count.', 400, 'VALIDATION_ERROR'));
    }

    let score = 0;
    const attemptItems = quiz.questions.map((question) => {
      const given = answers.find((answer) => answer.questionId === question._id.toString());
      const givenAnswer = String(given?.answer || '');
      const correct = givenAnswer.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase();
      if (correct) score++;
      return {
        questionId: question._id,
        type: question.type,
        question: question.question,
        userAnswer: givenAnswer || 'No answer',
        correct: Boolean(correct),
        correctAnswer: question.correctAnswer,
        explanation: question.explanation
      };
    });

    quiz.submitted = true;
    await quiz.save();

    const total = quiz.questions.length;
    const percent = parseFloat(((score / total) * 100).toFixed(2));

    const attempt = await QuizAttempt.create({
      userId: quiz.userId,
      subjectId: quiz.subjectId,
      quizId: quiz._id,
      score,
      total,
      percent,
      items: attemptItems
    });

    res.status(200).json({
      attemptId: attempt._id,
      score,
      total,
      percent,
      results: attemptItems.map((item) => ({
        questionId: item.questionId,
        correct: item.correct,
        correctAnswer: item.correctAnswer,
        explanation: item.explanation
      }))
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { generateQuiz, submitAttempt };
