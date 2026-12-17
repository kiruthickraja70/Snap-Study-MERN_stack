import { validationResult } from 'express-validator';
import { Document } from '../models/Document.js';
import { Summary } from '../models/Summary.js';
import { Chat } from '../models/Chat.js';
import { Quiz } from '../models/Quiz.js';

export function createAiController(aiService) {
  async function findOwnedDocument(documentId, userId) {
    return Document.findOne({ _id: documentId, userId });
  }

  async function generateSummary(req, res, next) {
    try {
      const doc = await findOwnedDocument(req.params.documentId, req.user._id);
      if (!doc) {
        return res.status(404).json({ message: 'Document not found or access denied.' });
      }

      const result = await aiService.generateDocumentSummary(doc.extractedText, doc.title);

      const saved = await Summary.create({
        userId: req.user._id,
        documentId: doc._id,
        summary: result.summary,
        keyPoints: result.keyPoints,
        definitions: result.definitions,
        examNotes: result.examNotes,
      });

      return res.status(201).json({
        summary: saved,
        documentTitle: doc.title,
      });
    } catch (err) {
      next(err);
    }
  }

  async function generateKeyPoints(req, res, next) {
    try {
      const doc = await findOwnedDocument(req.params.documentId, req.user._id);
      if (!doc) {
        return res.status(404).json({ message: 'Document not found or access denied.' });
      }

      const result = await aiService.generateKeyPointsAndConcepts(doc.extractedText, doc.title);
      return res.status(200).json({
        documentId: doc._id,
        documentTitle: doc.title,
        ...result,
      });
    } catch (err) {
      next(err);
    }
  }

  async function getChat(req, res, next) {
    try {
      const doc = await findOwnedDocument(req.params.documentId, req.user._id);
      if (!doc) {
        return res.status(404).json({ message: 'Document not found or access denied.' });
      }

      const chat = await Chat.findOne({ userId: req.user._id, documentId: doc._id }).lean();
      return res.status(200).json({
        documentId: doc._id,
        documentTitle: doc.title,
        messages: chat?.messages || [],
      });
    } catch (err) {
      next(err);
    }
  }

  async function chatWithDocument(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }

      const doc = await findOwnedDocument(req.params.documentId, req.user._id);
      if (!doc) {
        return res.status(404).json({ message: 'Document not found or access denied.' });
      }

      const question = String(req.body.message).trim();
      let chat = await Chat.findOne({ userId: req.user._id, documentId: doc._id });
      const existingMessages = chat?.messages || [];

      const answer = await aiService.answerDocumentQuestion(
        doc.extractedText,
        doc.title,
        existingMessages,
        question
      );

      if (!chat) {
        chat = new Chat({
          userId: req.user._id,
          documentId: doc._id,
          messages: [],
        });
      }

      chat.messages.push(
        { role: 'user', content: question, timestamp: new Date() },
        { role: 'assistant', content: answer, timestamp: new Date() }
      );

      await chat.save();

      return res.status(200).json({
        reply: answer,
        messages: chat.messages,
      });
    } catch (err) {
      next(err);
    }
  }

  async function clearChat(req, res, next) {
    try {
      const doc = await findOwnedDocument(req.params.documentId, req.user._id);
      if (!doc) {
        return res.status(404).json({ message: 'Document not found or access denied.' });
      }

      await Chat.deleteOne({ userId: req.user._id, documentId: doc._id });
      return res.status(200).json({ message: 'Conversation cleared.', messages: [] });
    } catch (err) {
      next(err);
    }
  }

  async function getHistory(req, res, next) {
    try {
      const [summaries, chats, quizzes, totalDocuments] = await Promise.all([
        Summary.find({ userId: req.user._id })
          .populate('documentId', 'title subject fileType')
          .sort({ createdAt: -1 })
          .lean(),
        Chat.find({ userId: req.user._id })
          .populate('documentId', 'title subject fileType')
          .sort({ updatedAt: -1 })
          .lean(),
        Quiz.find({ userId: req.user._id })
          .populate('documentId', 'title subject fileType')
          .sort({ createdAt: -1 })
          .lean(),
        Document.countDocuments({ userId: req.user._id }),
      ]);

      return res.status(200).json({
        stats: {
          totalDocuments,
          totalSummaries: summaries.length,
          totalQuizzes: quizzes.length,
          totalChats: chats.length,
        },
        summaries,
        chats,
        quizzes,
      });
    } catch (err) {
      next(err);
    }
  }

  return {
    generateSummary,
    generateKeyPoints,
    getChat,
    chatWithDocument,
    clearChat,
    getHistory,
  };
}
