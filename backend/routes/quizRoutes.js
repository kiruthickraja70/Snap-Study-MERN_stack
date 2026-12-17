import { Router } from 'express';
import { body } from 'express-validator';
import { createQuizController } from '../controllers/quizController.js';
import { protect } from '../middleware/authMiddleware.js';

export function createQuizRoutes(aiService) {
  const router = Router();
  const controller = createQuizController(aiService);

  router.use(protect);

  router.post(
    '/generate/:documentId',
    [
      body('difficulty')
        .optional()
        .isIn(['easy', 'medium', 'hard'])
        .withMessage('Difficulty must be easy, medium, or hard.'),
      body('numQuestions')
        .optional()
        .isInt({ min: 1, max: 15 })
        .withMessage('Number of questions must be between 1 and 15.'),
    ],
    controller.generateQuiz
  );

  router.get('/', controller.getQuizzes);
  router.get('/:id', controller.getQuizById);
  router.post(
    '/:id/submit',
    [body('answers').isArray({ min: 1 }).withMessage('Answers must be a non-empty array.')],
    controller.submitQuiz
  );

  return router;
}
