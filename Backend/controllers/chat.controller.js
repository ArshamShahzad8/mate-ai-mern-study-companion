const ChatSession = require('../models/ChatSession.model');
const Subject = require('../models/Subject.model');
const Note = require('../models/Note.model');
const { AppError } = require('../middleware/errorHandler');
const { generateText } = require('../services/ai.service');
const { buildChatPrompt } = require('../utils/aiPrompts');

const createSession = async (req, res, next) => {
  try {
    const { subjectId, title } = req.body;

    let subject = null;
    if (subjectId) {
      subject = await Subject.findById(subjectId);
      if (!subject) return next(new AppError('Subject not found.', 404, 'NOT_FOUND'));
      if (subject.userId.toString() !== req.user.userId) {
        return next(new AppError('Access forbidden.', 403, 'FORBIDDEN'));
      }
    }

    const session = await ChatSession.create({
      userId: req.user.userId,
      subjectId: subjectId || null,
      title: title || (subject ? `Chat - ${subject.name}` : 'General Chat')
    });

    res.status(201).json({
      sessionId: session._id,
      subjectId: session.subjectId,
      title: session.title,
      createdAt: session.createdAt
    });
  } catch (err) {
    next(err);
  }
};

const sendMessage = async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return next(new AppError('Message cannot be empty.', 400, 'VALIDATION_ERROR'));
    }

    const session = req.resource;
    let subject = null;
    let readyNotes = [];

    if (session.subjectId) {
      subject = await Subject.findById(session.subjectId);
      if (!subject) return next(new AppError('Subject not found.', 404, 'NOT_FOUND'));

      readyNotes = await Note.find({
        subjectId: session.subjectId,
        userId: req.user.userId,
        status: 'ready',
        extractedText: { $ne: null }
      })
        .sort({ updatedAt: -1 })
        .limit(8)
        .select('title extractedText');
    }

    const prompt = buildChatPrompt({
      subjectName: subject?.name || 'General study help',
      notes: readyNotes,
      history: session.messages,
      message: message.trim()
    });

    const aiResult = await generateText({
      prompt,
      generationConfig: {
        temperature: 0.35
      }
    });

    const userMsg = { role: 'user', content: message.trim(), timestamp: new Date() };
    const aiMsg = { role: 'assistant', content: aiResult.text, timestamp: new Date() };

    session.messages.push(userMsg, aiMsg);
    await session.save();

    const saved = session.messages.slice(-2);
    res.status(200).json({
      userMessage: {
        id: saved[0]._id,
        role: 'user',
        content: saved[0].content,
        timestamp: saved[0].timestamp
      },
      aiResponse: {
        id: saved[1]._id,
        role: 'assistant',
        content: saved[1].content,
        timestamp: saved[1].timestamp
      }
    });
  } catch (err) {
    next(err);
  }
};

const getChatHistory = async (req, res, next) => {
  try {
    const session = req.resource;
    res.status(200).json({
      sessionId: session._id,
      messages: session.messages.map((message) => ({
        id: message._id,
        role: message.role,
        content: message.content,
        timestamp: message.timestamp
      }))
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { createSession, sendMessage, getChatHistory };
