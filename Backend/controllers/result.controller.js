const QuizAttempt = require('../models/QuizAttempt.model');
const FlashcardDeck = require('../models/Flashcard.model');
const { AppError } = require('../middleware/errorHandler');

const allowedTypes = ['all', 'quiz', 'flashcards'];

const includesQuery = (item, query) => {
  if (!query) return true;
  return [
    item.subjectName,
    item.question,
    item.front,
    item.correctAnswer,
    item.userAnswer,
    item.explanation,
    item.type
  ].join(' ').toLowerCase().includes(query.toLowerCase());
};

const listResults = async (req, res, next) => {
  try {
    const {
      q = '',
      type = 'all',
      subjectId = '',
      days = 7
    } = req.query;

    if (!allowedTypes.includes(type)) {
      return next(new AppError('Invalid result type.', 400, 'VALIDATION_ERROR', { allowed: allowedTypes }));
    }

    const since = new Date(Date.now() - Math.max(1, Number(days || 7)) * 24 * 60 * 60 * 1000);
    const query = q.trim();
    const results = { quiz: [], flashcards: [] };

    if (type === 'all' || type === 'quiz') {
      const attempts = await QuizAttempt.find({
        userId: req.user.userId,
        createdAt: { $gte: since },
        ...(subjectId ? { subjectId } : {})
      })
        .populate('subjectId', 'name color')
        .populate('quizId', 'title')
        .sort('-createdAt')
        .limit(50);

      results.quiz = attempts.flatMap((attempt) => attempt.items
        .filter((item) => !item.correct)
        .map((item) => ({
          id: `${attempt._id}-${item.questionId}`,
          resultType: 'quiz',
          attemptId: attempt._id,
          quizId: attempt.quizId?._id || attempt.quizId,
          quizTitle: attempt.quizId?.title || 'Quiz',
          subjectId: attempt.subjectId?._id || attempt.subjectId,
          subjectName: attempt.subjectId?.name || 'Subject',
          subjectColor: attempt.subjectId?.color || '#14B8A6',
          type: item.type,
          question: item.question,
          correctAnswer: item.correctAnswer,
          userAnswer: item.userAnswer,
          explanation: item.explanation,
          score: attempt.score,
          total: attempt.total,
          percent: attempt.percent,
          createdAt: attempt.createdAt
        })))
        .filter((item) => includesQuery(item, query));
    }

    if (type === 'all' || type === 'flashcards') {
      const decks = await FlashcardDeck.find({
        userId: req.user.userId,
        ...(subjectId ? { subjectId } : {})
      })
        .populate('subjectId', 'name color')
        .sort('-updatedAt')
        .limit(50);

      results.flashcards = decks.flatMap((deck) => deck.cards
        .filter((card) => card.status === 'review' && new Date(card.updatedAt) >= since)
        .map((card) => ({
          id: `${deck._id}-${card._id}`,
          resultType: 'flashcards',
          deckId: deck._id,
          cardId: card._id,
          subjectId: deck.subjectId?._id || deck.subjectId,
          subjectName: deck.subjectId?.name || 'Subject',
          subjectColor: deck.subjectId?.color || '#14B8A6',
          front: card.front,
          back: card.back,
          correctAnswer: card.back,
          userAnswer: 'Marked for review',
          status: 'Review',
          createdAt: card.updatedAt
        })))
        .filter((item) => includesQuery(item, query));
    }

    const items = [...results.quiz, ...results.flashcards]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    res.status(200).json({
      query,
      type,
      subjectId: subjectId || null,
      days: Number(days || 7),
      results,
      items,
      totalCount: items.length
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { listResults };
