import { body, param } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';

const idParam = param('id').isInt({ min: 1 }).withMessage('A valid id is required').toInt();

export const idValidation = [idParam, validateRequest];

export const createGoalValidation = [
  body('careerProfileId').isInt({ min: 1 }).withMessage('careerProfileId is required').toInt(),
  body('targetDate').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('targetDate must be a valid date'),
  body('notes').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  validateRequest,
];

export const recommendPathValidation = [
  body('careerProfileId').optional().isInt({ min: 1 }).toInt(),
  validateRequest,
];
