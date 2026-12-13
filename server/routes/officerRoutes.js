import { Router } from 'express';
import { body } from 'express-validator';
import { getOfficers, getOfficer, createOfficer, updateOfficer, deleteOfficer } from '../controllers/officerController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect, authorize('admin'));

const common = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('department').notEmpty().withMessage('Department is required').isMongoId().withMessage('Invalid department'),
  body('phone').optional({ values: 'falsy' }).matches(/^[0-9+\-\s]{7,15}$/).withMessage('Enter a valid phone number'),
];

router.get('/', getOfficers);
router.get('/:id', getOfficer);
router.post(
  '/',
  [...common, body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail(), body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')],
  validate,
  createOfficer
);
router.put('/:id', [...common, body('password').optional({ values: 'falsy' }).isLength({ min: 6 }).withMessage('Password must be at least 6 characters')], validate, updateOfficer);
router.delete('/:id', deleteOfficer);

export default router;
