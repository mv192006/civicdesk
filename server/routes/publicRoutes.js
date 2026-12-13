import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { trackPublicComplaint, transparency } from '../controllers/publicController.js';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false, message: { success: false, message: 'Too many requests. Please try again later.' } });
router.use(limiter);
router.get('/track/:complaintId', trackPublicComplaint);
router.get('/transparency', transparency);
export default router;
