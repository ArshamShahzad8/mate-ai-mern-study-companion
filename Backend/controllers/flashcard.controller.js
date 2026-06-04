const FlashcardDeck = require('../models/Flashcard.model');
const Subject = require('../models/Subject.model');
const Note = require('../models/Note.model');
const { AppError } = require('../middleware/errorHandler');
const { generateJson } = require('../services/ai.service');
const { buildFlashcardPrompt } = require('../utils/aiPrompts');
const { requireArray, requireObject } = require('../utils/json.utils');

const cleanText = (value) => String(value || '').trim();

const normalizeFlashcards = (payload, cardCount) => {
  const root = requireObject(payload, 'Flashcard response');
  const rawCards = requireArray(root.cards, 'cards');

  const cards = rawCards.slice(0, cardCount).map((rawCard, index) => {
    const card = requireObject(rawCard, `cards[${index}]`);
    const front = cleanText(card.front);
    const back = cleanText(card.back);

    if (!front || !back) {
      throw new AppError('AI returned an incomplete flashcard.', 502, 'AI_INVALID_RESPONSE', { index });
    }

    return { front, back };
  });

  if (cards.length === 0) {
    throw new AppError('AI did not return flashcards.', 502, 'AI_INVALID_RESPONSE');
  }

  return cards;
};

const generateDeck = async (req, res, next) => {
  try {
    const { subjectId, noteIds, cardCount = 15 } = req.body;
    const finalCardCount = Number(cardCount);

    if (finalCardCount < 1 || finalCardCount > 50) {
      return next(new AppError('cardCount must be between 1 and 50.', 400, 'VALIDATION_ERROR'));
    }

    const subject = await Subject.findById(subjectId);
    if (!subject) return next(new AppError('Subject not found.', 404, 'NOT_FOUND'));
    if (subject.userId.toString() !== req.user.userId) {
      return next(new AppError('Access forbidden.', 403, 'FORBIDDEN'));
    }

    const noteFilter = { subjectId, userId: req.user.userId, status: 'ready' };
    if (Array.isArray(noteIds) && noteIds.length) noteFilter._id = { $in: noteIds };

    const readyNotes = await Note.find(noteFilter)
      .sort({ updatedAt: -1 })
      .limit(Array.isArray(noteIds) && noteIds.length ? noteIds.length : 8)
      .select('title extractedText');

    if (readyNotes.length === 0) {
      return next(new AppError('No ready notes available to generate flashcards from.', 422, 'NO_CONTENT'));
    }

    const prompt = buildFlashcardPrompt({
      subjectName: subject.name,
      notes: readyNotes,
      cardCount: finalCardCount
    });

    const aiResult = await generateJson({
      prompt,
      generationConfig: {
        temperature: 0.25
      }
    });
    const cards = normalizeFlashcards(aiResult.data, finalCardCount);

    const deck = await FlashcardDeck.create({ userId: req.user.userId, subjectId, cards });

    res.status(201).json({
      deckId: deck._id,
      cards: deck.cards.map((card) => ({
        id: card._id,
        front: card.front,
        back: card.back
      }))
    });
  } catch (err) {
    next(err);
  }
};

const updateCardReview = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['known', 'review'].includes(status)) {
      return next(new AppError('Status must be "known" or "review".', 400, 'VALIDATION_ERROR'));
    }

    const deck = req.resource;
    const { cardId } = req.params;
    const card = deck.cards.id(cardId);
    if (!card) return next(new AppError('Card not found.', 404, 'NOT_FOUND'));

    card.status = status;
    card.updatedAt = new Date();
    await deck.save();

    res.status(200).json({ cardId: card._id, status: card.status, updatedAt: card.updatedAt });
  } catch (err) {
    next(err);
  }
};

module.exports = { generateDeck, updateCardReview };
