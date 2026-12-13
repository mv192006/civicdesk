import { Router } from 'express';
import { body } from 'express-validator';
import { createUser, getUsers, getUser, updateProfile, updateUser, deleteUser } from '../controllers/userController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);

const rules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('phone').optional({ values: 'falsy' }).matches(/^[0-9+\-\s]{7,15}$/).withMessage('Enter a valid phone number'),
];

router.put('/profile', rules, validate, updateProfile); // must come before /:id
router.get('/', authorize('admin'), getUsers);
router.post(
  '/',
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('phone').optional({ values: 'falsy' }).matches(/^[0-9+\-\s]{7,15}$/).withMessage('Enter a valid phone number'),
  ],
  validate,
  createUser
);
router.get('/:id', getUser);
router.put('/:id', authorize('admin'), rules, validate, updateUser);
router.delete('/:id', authorize('admin'), deleteUser);

export default router;
