import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';
import { REPORT_STATUSES, TASK_PRIORITIES } from '../../utils/constants.js';

const reportIdParam = param('id').isInt({ min: 1 }).withMessage('A valid report id is required').toInt();

export const reportIdValidation = [reportIdParam, validateRequest];

export const listMyReportsValidation = [
  query('status').optional().isIn(REPORT_STATUSES),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const createReportValidation = [
  body('category').trim().notEmpty().withMessage('A report category is required').isLength({ max: 50 }),
  body('title').trim().notEmpty().withMessage('A report title is required').isLength({ max: 200 }),
  body('description').trim().notEmpty().withMessage('A report description is required').isLength({ max: 10000 }),
  body('priority').optional().isIn(TASK_PRIORITIES),
  body('isAnonymous').optional().isBoolean().toBoolean(),
  validateRequest,
];

export const listAdminReportsValidation = [
  query('status').optional().isIn(REPORT_STATUSES),
  query('category').optional().trim().isLength({ max: 50 }),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const updateAdminReportValidation = [
  reportIdParam,
  body('status').isIn(REPORT_STATUSES).withMessage('A valid report status is required'),
  body('message').trim().notEmpty().withMessage('An update message is required').isLength({ max: 5000 }),
  validateRequest,
];
