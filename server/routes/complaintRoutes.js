import { Router } from 'express';
import { body, query } from 'express-validator';
import {
  createComplaint, getComplaints, getComplaint, updateComplaint, deleteComplaint,
  assignComplaint, updateStatus, getStats, getMapComplaints, escalateComplaints,
} from '../controllers/complaintController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadMiddleware } from '../utils/upload.js';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants.js';

const router = Router();
router.use(protect);

const coordinateRule = body('coordinates').optional({ values: 'falsy' }).custom((value) => {
  try {
    const p = typeof value === 'string' ? JSON.parse(value) : value;
    return p && Number.isFinite(Number(p.lat)) && Number(p.lat) >= -90 && Number(p.lat) <= 90 && Number.isFinite(Number(p.lng)) && Number(p.lng) >= -180 && Number(p.lng) <= 180;
  } catch { return false; }
}).withMessage('Coordinates must contain valid latitude and longitude');

const createRules = [
  body('title').trim().isLength({ min: 5, max: 120 }).withMessage('Title must be 5–120 characters'),
  body('description').trim().isLength({ min: 10, max: 2000 }).withMessage('Description must be at least 10 characters'),
  body('category').isIn(CATEGORIES).withMessage('Choose a valid category'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('priority').optional({ values: 'falsy' }).isIn(PRIORITIES).withMessage('Invalid priority'),
  coordinateRule,
];
const editRules = [
  body('title').optional().trim().isLength({ min: 5, max: 120 }).withMessage('Title must be 5–120 characters'),
  body('description').optional().trim().isLength({ min: 10, max: 2000 }).withMessage('Description must be at least 10 characters'),
  body('category').optional().isIn(CATEGORIES).withMessage('Choose a valid category'),
  body('location').optional().trim().notEmpty().withMessage('Location is required'),
  body('priority').optional({ values: 'falsy' }).isIn(PRIORITIES).withMessage('Invalid priority'),
  coordinateRule,
];

router.get('/stats', getStats); // before /:id
router.get('/map', authorize('admin'), [query('category').optional({ values: 'falsy' }).isIn(CATEGORIES), query('status').optional({ values: 'falsy' }).isIn(STATUSES)], validate, getMapComplaints);
router.post('/escalate', authorize('admin'), escalateComplaints);
router.route('/')
  .get(getComplaints)
  .post(authorize('citizen'), uploadMiddleware.single('image'), createRules, validate, createComplaint);

router.route('/:id')
  .get(getComplaint)
  .put(authorize('citizen', 'admin'), uploadMiddleware.single('image'), editRules, validate, updateComplaint)
  .delete(authorize('citizen', 'admin'), deleteComplaint);

router.put(
  '/:id/assign',
  authorize('admin'),
  [
    body('department').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid department'),
    body('officer').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid officer'),
    body('priority').optional({ values: 'falsy' }).isIn(PRIORITIES).withMessage('Invalid priority'),
  ],
  validate,
  assignComplaint
);
router.put(
  '/:id/status',
  authorize('admin', 'officer'),
  [body('status').isIn(STATUSES).withMessage('Invalid status'), body('remarks').optional().isLength({ max: 500 }).withMessage('Remarks are too long')],
  validate,
  updateStatus
);

export default router;
