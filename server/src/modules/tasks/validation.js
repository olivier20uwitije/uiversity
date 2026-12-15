import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';
import { TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES } from '../../utils/constants.js';

const idParam = param('id').isInt({ min: 1 }).withMessage('A valid task id is required').toInt();

export const idValidation = [idParam, validateRequest];

export const listTasksValidation = [
  query('status').optional().isIn(TASK_STATUSES),
  query('category').optional().isIn(TASK_CATEGORIES),
  query('priority').optional().isIn(TASK_PRIORITIES),
  query('courseId').optional().isInt({ min: 1 }).toInt(),
  query('search').optional().trim().isLength({ max: 100 }),
  query('from').optional().isISO8601().withMessage('from must be a valid date'),
  query('to').optional().isISO8601().withMessage('to must be a valid date'),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const createTaskValidation = [
  body('title').trim().notEmpty().withMessage('Task title is required').isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('category').optional().isIn(TASK_CATEGORIES).withMessage('Invalid task category'),
  body('priority').optional().isIn(TASK_PRIORITIES).withMessage('Invalid task priority'),
  body('status').optional().isIn(TASK_STATUSES).withMessage('Invalid task status'),
  body('courseId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('dueAt').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('dueAt must be a valid date/time'),
  body('reminderAt').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('reminderAt must be a valid date/time'),
  validateRequest,
];

export const updateTaskValidation = [
  idParam,
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('category').optional().isIn(TASK_CATEGORIES),
  body('priority').optional().isIn(TASK_PRIORITIES),
  body('status').optional().isIn(TASK_STATUSES),
  body('courseId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('dueAt').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('reminderAt').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  validateRequest,
];
