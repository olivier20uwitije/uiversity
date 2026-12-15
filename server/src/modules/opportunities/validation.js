import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';
import { OPPORTUNITY_CATEGORIES } from '../../utils/constants.js';

const idParam = param('id').isInt({ min: 1 }).withMessage('A valid id is required').toInt();
const applicationIdParam = param('applicationId').isInt({ min: 1 }).withMessage('A valid application id is required').toInt();
const applicationStatuses = ['applied', 'shortlisted', 'interview', 'accepted', 'rejected', 'withdrawn'];

export const listValidation = [
  query('search').optional().trim().isLength({ max: 120 }),
  query('category').optional().isIn(OPPORTUNITY_CATEGORIES),
  query('location').optional().trim().isLength({ max: 120 }),
  query('remote').optional().isIn(['0', '1', 'true', 'false']),
  query('deadline').optional().isISO8601().withMessage('deadline must be a valid date'),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const idValidation = [idParam, validateRequest];

export const applyValidation = [
  idParam,
  body('notes').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  validateRequest,
];

export const updateApplicationValidation = [
  applicationIdParam,
  body('status').isIn(applicationStatuses).withMessage('Invalid application status'),
  validateRequest,
];

export const createOpportunityValidation = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('description').trim().notEmpty().withMessage('Description is required').isLength({ max: 10000 }),
  body('organization').trim().notEmpty().withMessage('Organization is required').isLength({ max: 180 }),
  body('category').isIn(OPPORTUNITY_CATEGORIES).withMessage('Invalid category'),
  body('requiredSkills').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('eligibility').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('location').optional({ nullable: true }).trim().isLength({ max: 150 }),
  body('isRemote').optional().isBoolean().toBoolean(),
  body('applicationDeadline').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('applicationLink').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 500 }),
  body('postedAt').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('status').optional().isIn(['open', 'closed', 'draft']),
  validateRequest,
];

export const updateOpportunityValidation = [
  idParam,
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional().trim().notEmpty().isLength({ max: 10000 }),
  body('organization').optional().trim().notEmpty().isLength({ max: 180 }),
  body('category').optional().isIn(OPPORTUNITY_CATEGORIES),
  body('requiredSkills').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('eligibility').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('location').optional({ nullable: true }).trim().isLength({ max: 150 }),
  body('isRemote').optional().isBoolean().toBoolean(),
  body('applicationDeadline').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('applicationLink').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 500 }),
  body('postedAt').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('status').optional().isIn(['open', 'closed', 'draft']),
  validateRequest,
];
