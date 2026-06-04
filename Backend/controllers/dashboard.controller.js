const Subject = require('../models/Subject.model');
const Note = require('../models/Note.model');
const Quiz = require('../models/Quiz.model');
const QuizAttempt = require('../models/QuizAttempt.model');
const FlashcardDeck = require('../models/Flashcard.model');
const Summary = require('../models/Summary.model');

const sameDayKey = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
};

const buildWeekDays = () => {
  const today = new Date();
  return Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - offset));
    date.setHours(0, 0, 0, 0);

    return {
      key: date.toISOString(),
      label: date.toLocaleDateString('en', { weekday: 'short' }),
      score: 0
    };
  });
};

const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const [subjects, notes, quizzes, attempts, decks, summaries] = await Promise.all([
      Subject.find({ userId }).sort('-createdAt'),
      Note.find({ userId }).populate('subjectId', 'name color').sort('-createdAt'),
      Quiz.find({ userId }).populate('subjectId', 'name color').sort('-createdAt'),
      QuizAttempt.find({ userId }).sort('-createdAt'),
      FlashcardDeck.find({ userId }).populate('subjectId', 'name color').sort('-createdAt'),
      Summary.find({ userId }).populate('subjectId', 'name color').sort('-createdAt')
    ]);

    const subjectCards = subjects.map((subject) => {
      const subjectId = subject._id.toString();
      const subjectNotes = notes.filter((note) => note.subjectId?._id?.toString() === subjectId || note.subjectId?.toString() === subjectId);
      const subjectQuizzes = quizzes.filter((quiz) => quiz.subjectId?._id?.toString() === subjectId || quiz.subjectId?.toString() === subjectId);
      const subjectAttempts = attempts.filter((attempt) => attempt.subjectId?.toString() === subjectId);
      const subjectDecks = decks.filter((deck) => deck.subjectId?._id?.toString() === subjectId || deck.subjectId?.toString() === subjectId);
      const subjectSummaries = summaries.filter((summary) => summary.subjectId?._id?.toString() === subjectId || summary.subjectId?.toString() === subjectId);
      const flashcards = subjectDecks.flatMap((deck) => deck.cards || []);
      const knownCards = flashcards.filter((card) => card.status === 'known').length;
      const reviewCards = flashcards.filter((card) => card.status === 'review').length;
      const quizQuestions = subjectQuizzes.reduce((sum, quiz) => sum + quiz.questions.length, 0);
      const submittedQuizzes = subjectAttempts.length;
      const attemptScore = subjectAttempts.reduce((sum, attempt) => sum + attempt.score, 0);
      const attemptTotal = subjectAttempts.reduce((sum, attempt) => sum + attempt.total, 0);

      const noteScore = Math.min(100, subjectNotes.length * 18);
      const quizScore = Math.min(100, subjectQuizzes.length * 22 + submittedQuizzes * 8);
      const flashScore = Math.min(100, flashcards.length * 7 + knownCards * 5);
      const summaryScore = Math.min(100, subjectSummaries.length * 20);
      const progress = Math.round((noteScore + quizScore + flashScore + summaryScore) / 4);

      return {
        id: subject._id,
        name: subject.name,
        color: subject.color,
        notesCount: subjectNotes.length,
        readyNotesCount: subjectNotes.filter((note) => note.status === 'ready').length,
        summariesCount: subjectSummaries.length,
        quizzesCount: subjectQuizzes.length,
        submittedQuizzes,
        quizCorrect: attemptScore,
        quizWrong: Math.max(0, attemptTotal - attemptScore),
        quizQuestions,
        flashcardDecksCount: subjectDecks.length,
        flashcardsReviewed: flashcards.length,
        flashcardsKnown: knownCards,
        flashcardsReview: reviewCards,
        progress,
        updatedAt: [
          subject.updatedAt,
          subjectNotes[0]?.updatedAt,
          subjectQuizzes[0]?.updatedAt,
          subjectDecks[0]?.updatedAt,
          subjectSummaries[0]?.updatedAt
        ].filter(Boolean).sort((a, b) => new Date(b) - new Date(a))[0] || subject.updatedAt
      };
    });

    const weekly = buildWeekDays();
    notes.forEach((note) => {
      const day = weekly.find((item) => item.key === sameDayKey(note.createdAt));
      if (day) day.score += 10;
    });
    quizzes.forEach((quiz) => {
      const day = weekly.find((item) => item.key === sameDayKey(quiz.createdAt));
      if (day) day.score += 12;
    });
    decks.forEach((deck) => {
      const day = weekly.find((item) => item.key === sameDayKey(deck.createdAt));
      if (day) day.score += Math.min(18, deck.cards.length * 3);
    });
    summaries.forEach((summary) => {
      const day = weekly.find((item) => item.key === sameDayKey(summary.createdAt));
      if (day) day.score += 8;
    });

    const recentNotes = notes.slice(0, 5).map((note) => ({
      id: note._id,
      title: note.title,
      fileType: note.fileType,
      status: note.status,
      subjectId: note.subjectId?._id || note.subjectId,
      subjectName: note.subjectId?.name || 'Subject',
      subjectColor: note.subjectId?.color || '#14B8A6',
      createdAt: note.createdAt
    }));

    res.status(200).json({
      totals: {
        subjects: subjects.length,
        notes: notes.length,
        readyNotes: notes.filter((note) => note.status === 'ready').length,
        summaries: summaries.length,
        quizzes: quizzes.length,
        submittedQuizzes: quizzes.filter((quiz) => quiz.submitted).length,
        quizAttempts: attempts.length,
        quizCorrect: attempts.reduce((sum, attempt) => sum + attempt.score, 0),
        quizWrong: attempts.reduce((sum, attempt) => sum + Math.max(0, attempt.total - attempt.score), 0),
        quizQuestions: quizzes.reduce((sum, quiz) => sum + quiz.questions.length, 0),
        flashcardDecks: decks.length,
        flashcards: decks.reduce((sum, deck) => sum + deck.cards.length, 0),
        flashcardsKnown: decks.reduce((sum, deck) => sum + deck.cards.filter((card) => card.status === 'known').length, 0)
      },
      recentNotes,
      subjects: subjectCards,
      weekly: weekly.map((day) => ({ ...day, score: Math.min(100, day.score) }))
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboard };
