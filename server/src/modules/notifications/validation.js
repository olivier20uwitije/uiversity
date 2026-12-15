import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';

const idParam = param('id').isInt({ min: 1 }).withMessage('A valid notification id is required').toInt();

export const listNotificationsValidation = [
  query('isRead').optional().isBoolean().toBoolean(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const notificationIdValidation = [idParam, validateRequest];

export const testNotificationValidation = [
  body('userId').isInt({ min: 1 }).withMessage('A valid target user id is required').toInt(),
  body('type').optional().trim().isLength({ max: 40 }),
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('body').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('link').optional({ nullable: true, checkFalsy: true }).isURL().withMessage('link must be a valid URL'),
  body('priority').optional().isIn(['low', 'normal', 'high']),
  validateRequest,
];
