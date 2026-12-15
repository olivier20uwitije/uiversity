import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';
import { MENTORSHIP_STATUSES } from '../../utils/constants.js';

const idParam = (message) => param('id').isInt({ min: 1 }).withMessage(message).toInt();
const mentorIdParam = param('mentorId').isInt({ min: 1 }).withMessage('A valid mentor id is required').toInt();
const requestIdParam = idParam('A valid mentorship request id is required');
const sessionIdParam = idParam('A valid session id is required');

export const listMentorsValidation = [
  query('search').optional().trim().isLength({ max: 100 }),
  query('available').optional().isBoolean().toBoolean(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const mentorIdValidation = [idParam('A valid mentor id is required'), validateRequest];

export const profileValidation = [
  body('headline').trim().notEmpty().withMessage('A headline is required').isLength({ max: 200 }),
  body('expertise').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('skills').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('experienceYears').optional().isInt({ min: 0, max: 60 }).toInt(),
  body('availability').optional({ nullable: true }).trim().isLength({ max: 100 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('isAvailable').optional().isBoolean().toBoolean(),
  validateRequest,
];

export const updateProfileValidation = [
  body('headline').optional().trim().notEmpty().isLength({ max: 200 }),
  body('expertise').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('skills').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('experienceYears').optional().isInt({ min: 0, max: 60 }).toInt(),
  body('availability').optional({ nullable: true }).trim().isLength({ max: 100 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('isAvailable').optional().isBoolean().toBoolean(),
  validateRequest,
];

export const listRequestsValidation = [
  query('status').optional().isIn(MENTORSHIP_STATUSES),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const sendRequestValidation = [
  mentorIdParam,
  body('message').trim().notEmpty().withMessage('A message is required').isLength({ max: 2000 }),
  body('goal').trim().notEmpty().withMessage('A goal is required').isLength({ max: 200 }),
  validateRequest,
];

export const requestIdValidation = [requestIdParam, validateRequest];

export const createSessionValidation = [
  requestIdParam,
  body('title').trim().notEmpty().withMessage('A session title is required').isLength({ max: 200 }),
  body('scheduledAt').isISO8601().withMessage('A valid scheduled date is required').toDate(),
  body('durationMinutes').optional().isInt({ min: 1, max: 480 }).toInt(),
  body('meetingLink').optional({ nullable: true, checkFalsy: true }).isURL().withMessage('Meeting link must be a valid external URL'),
  body('notes').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  validateRequest,
];

export const sessionIdValidation = [sessionIdParam, validateRequest];

export const updateSessionValidation = [
  sessionIdParam,
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('scheduledAt').optional().isISO8601().toDate(),
  body('durationMinutes').optional().isInt({ min: 1, max: 480 }).toInt(),
  body('meetingLink').optional({ nullable: true, checkFalsy: true }).isURL().withMessage('Meeting link must be a valid external URL'),
  body('notes').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('status').optional().isIn(['scheduled', 'completed', 'cancelled']),
  validateRequest,
];

export const listSessionsValidation = [
  query('status').optional().isIn(['scheduled', 'completed', 'cancelled']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];
