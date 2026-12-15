import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';

const idParam = param('id').isInt({ min: 1 }).withMessage('A valid id is required').toInt();

export const idValidation = [idParam, validateRequest];

export const calendarValidation = [
  query('view').optional().isIn(['month', 'week', 'day']).withMessage('view must be month, week or day'),
  query('date').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('date must be YYYY-MM-DD'),
  validateRequest,
];

export const createTimetableValidation = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('startAt').isISO8601().withMessage('startAt must be a valid date/time'),
  body('endAt').isISO8601().withMessage('endAt must be a valid date/time'),
  body('courseId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('eventType').optional().isIn(['class', 'lab', 'tutorial', 'study', 'exam', 'meeting', 'other']),
  body('location').optional({ nullable: true }).trim().isLength({ max: 150 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  validateRequest,
];

export const updateTimetableValidation = [
  idParam,
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('startAt').optional().isISO8601(),
  body('endAt').optional().isISO8601(),
  body('courseId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('eventType').optional().isIn(['class', 'lab', 'tutorial', 'study', 'exam', 'meeting', 'other']),
  body('location').optional({ nullable: true }).trim().isLength({ max: 150 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  validateRequest,
];

export const createStudySessionValidation = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('startedAt').isISO8601().withMessage('startedAt must be a valid date/time'),
  body('endedAt').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('durationMinutes').optional().isInt({ min: 0, max: 1440 }).toInt(),
  body('courseId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('taskId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('notes').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  validateRequest,
];

export const updateStudySessionValidation = [
  idParam,
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('startedAt').optional().isISO8601(),
  body('endedAt').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('durationMinutes').optional().isInt({ min: 0, max: 1440 }).toInt(),
  body('courseId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('taskId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('notes').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  validateRequest,
];
