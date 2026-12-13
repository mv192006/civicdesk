import { Router } from 'express';
import { body } from 'express-validator';
import { getDepartments, getDepartment, createDepartment, updateDepartment, deleteDepartment } from '../controllers/departmentController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);

const rules = [
  body('name').trim().notEmpty().withMessage('Department name is required'),
  body('contactEmail').optional({ values: 'falsy' }).isEmail().withMessage('Enter a valid contact email'),
];

router.get('/', getDepartments);
router.get('/:id', getDepartment);
router.post('/', authorize('admin'), rules, validate, createDepartment);
router.put('/:id', authorize('admin'), rules, validate, updateDepartment);
router.delete('/:id', authorize('admin'), deleteDepartment);

export default router;
