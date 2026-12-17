import { Router } from 'express';
import { body } from 'express-validator';
import { changePassword, getProfile, updateProfile } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/profile', getProfile);
router.put(
  '/profile',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
    body('email').trim().isEmail().withMessage('Please provide a valid email address.'),
  ],
  updateProfile
);

router.put(
  '/change-password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters long.'),
  ],
  changePassword
);

export default router;
