import { Router } from 'express';
import { body } from 'express-validator';
import { createAiController } from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';

export function createAiRoutes(aiService) {
  const router = Router();
  const controller = createAiController(aiService);

  router.use(protect);

  router.get('/history', controller.getHistory);
  router.post('/summary/:documentId', controller.generateSummary);
  router.post('/key-points/:documentId', controller.generateKeyPoints);
  router.get('/chat/:documentId', controller.getChat);
  router.post(
    '/chat/:documentId',
    [
      body('message')
        .trim()
        .isLength({ min: 1, max: 2000 })
        .withMessage('Question cannot be empty and must be under 2000 characters.'),
    ],
    controller.chatWithDocument
  );
  router.delete('/chat/:documentId', controller.clearChat);

  return router;
}
