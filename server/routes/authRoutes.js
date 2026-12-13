import { Router } from 'express';
import { body } from 'express-validator';
import { register, login, getMe, updatePassword } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('phone').optional({ values: 'falsy' }).matches(/^[0-9+\-\s]{7,15}$/).withMessage('Enter a valid phone number'),
  ],
  validate,
  register
);
router.post(
  '/login',
  [body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail(), body('password').notEmpty().withMessage('Password is required')],
  validate,
  login
);
router.get('/me', protect, getMe);
router.put(
  '/password',
  protect,
  [body('currentPassword').notEmpty().withMessage('Current password is required'), body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')],
  validate,
  updatePassword
);

export default router;
