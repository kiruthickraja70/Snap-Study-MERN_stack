import { validationResult } from 'express-validator';
import { Document } from '../models/Document.js';
import { Quiz } from '../models/Quiz.js';

function sanitizeQuizForTaking(quizObj) {
  const isSubmitted = quizObj.submittedAt !== null && quizObj.score !== null;
  return {
    _id: quizObj._id,
    documentId: quizObj.documentId,
    difficulty: quizObj.difficulty,
    totalQuestions: quizObj.totalQuestions,
    score: quizObj.score,
    submittedAt: quizObj.submittedAt,
    createdAt: quizObj.createdAt,
    questions: quizObj.questions.map((q) => ({
      question: q.question,
      options: q.options,
      difficulty: q.difficulty,
      selectedAnswer: q.selectedAnswer ?? null,
      ...(isSubmitted
        ? {
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
          }
        : {}),
    })),
  };
}

export function createQuizController(aiService) {
  async function generateQuiz(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }

      const doc = await Document.findOne({
        _id: req.params.documentId,
        userId: req.user._id,
      });
      if (!doc) {
        return res.status(404).json({ message: 'Document not found or access denied.' });
      }

      const difficulty = req.body.difficulty || 'medium';
      const numQuestions = Number(req.body.numQuestions) || 5;

      const questions = await aiService.generateDocumentQuiz(doc.extractedText, doc.title, {
        difficulty,
        numQuestions,
      });

      const quiz = await Quiz.create({
        userId: req.user._id,
        documentId: doc._id,
        questions,
        difficulty,
        totalQuestions: questions.length,
      });

      return res.status(201).json({
        quiz: sanitizeQuizForTaking(quiz.toObject()),
      });
    } catch (err) {
      next(err);
    }
  }

  async function getQuizzes(req, res, next) {
    try {
      const quizzes = await Quiz.find({ userId: req.user._id })
        .populate('documentId', 'title subject')
        .sort({ createdAt: -1 })
        .lean();

      return res.status(200).json({
        quizzes: quizzes.map(sanitizeQuizForTaking),
      });
    } catch (err) {
      next(err);
    }
  }

  async function getQuizById(req, res, next) {
    try {
      const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.user._id })
        .populate('documentId', 'title subject')
        .lean();

      if (!quiz) {
        return res.status(404).json({ message: 'Quiz not found or access denied.' });
      }

      return res.status(200).json({ quiz: sanitizeQuizForTaking(quiz) });
    } catch (err) {
      next(err);
    }
  }

  async function submitQuiz(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }

      const quiz = await Quiz.findOne({ _id: req.params.id, userId: req.user._id });
      if (!quiz) {
        return res.status(404).json({ message: 'Quiz not found or access denied.' });
      }

      const { answers } = req.body;
      if (!Array.isArray(answers) || answers.length !== quiz.questions.length) {
        return res.status(400).json({
          message: `Please answer all ${quiz.questions.length} questions before submitting.`,
        });
      }

      let score = 0;
      quiz.questions.forEach((question, index) => {
        const selected = Number(answers[index]);
        const validChoice = Number.isInteger(selected) && selected >= 0 && selected <= 3 ? selected : null;
        question.selectedAnswer = validChoice;
        if (validChoice === question.correctAnswer) {
          score += 1;
        }
      });

      quiz.score = score;
      quiz.submittedAt = new Date();
      await quiz.save();

      await quiz.populate('documentId', 'title subject');
      return res.status(200).json({
        quiz: sanitizeQuizForTaking(quiz.toObject()),
      });
    } catch (err) {
      next(err);
    }
  }

  return {
    generateQuiz,
    getQuizzes,
    getQuizById,
    submitQuiz,
  };
}
