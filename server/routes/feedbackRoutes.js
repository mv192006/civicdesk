import { Router } from 'express';
import { body } from 'express-validator';
import { getFeedback, createFeedback, updateFeedback, deleteFeedback } from '../controllers/feedbackController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);

const rating = body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5').toInt();

router.get('/', authorize('citizen', 'admin'), getFeedback);
router.post('/', authorize('citizen'), [body('complaint').isMongoId().withMessage('Invalid complaint'), rating], validate, createFeedback);
router.put('/:id', authorize('citizen'), [body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5').toInt()], validate, updateFeedback);
router.delete('/:id', authorize('citizen', 'admin'), deleteFeedback);

export default router;
