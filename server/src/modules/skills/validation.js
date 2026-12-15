import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';
import { SKILL_LEVELS } from '../../utils/constants.js';

const idParam = param('id').isInt({ min: 1 }).withMessage('A valid id is required').toInt();
const skillIdParam = param('skillId').isInt({ min: 1 }).withMessage('A valid skill id is required').toInt();
const evidenceStatuses = ['unverified', 'submitted', 'verified', 'rejected'];
const evidenceTypes = ['project', 'certificate', 'course', 'assessment', 'work', 'other'];
const goalStatuses = ['active', 'completed', 'archived'];

export const catalogValidation = [
  query('category').optional().trim().isLength({ max: 40 }),
  validateRequest,
];

export const upsertUserSkillValidation = [
  body('skillId').isInt({ min: 1 }).withMessage('Skill is required').toInt(),
  body('level').optional().isIn(SKILL_LEVELS).withMessage('Invalid skill level'),
  body('selfRating').optional().isInt({ min: 1, max: 5 }).withMessage('selfRating must be between 1 and 5').toInt(),
  body('evidenceStatus').optional().isIn(evidenceStatuses).withMessage('Invalid evidence status'),
  body('notes').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('evidenceUrl').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 500 }),
  validateRequest,
];

export const skillIdValidation = [skillIdParam, validateRequest];

export const gapValidation = [
  query('careerProfileId').isInt({ min: 1 }).withMessage('careerProfileId is required').toInt(),
  validateRequest,
];

export const createGoalValidation = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('skillId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('targetDate').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('targetDate must be a valid date'),
  body('status').optional().isIn(goalStatuses),
  validateRequest,
];

export const updateGoalValidation = [
  idParam,
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('skillId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('targetDate').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('status').optional().isIn(goalStatuses),
  validateRequest,
];

export const idValidation = [idParam, validateRequest];

export const createEvidenceValidation = [
  body('skillId').isInt({ min: 1 }).withMessage('Skill is required').toInt(),
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('evidenceType').optional().isIn(evidenceTypes).withMessage('Invalid evidence type'),
  body('url').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 500 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('issuedBy').optional({ nullable: true }).trim().isLength({ max: 150 }),
  body('issuedAt').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('issuedAt must be a valid date'),
  validateRequest,
];

export const updateEvidenceValidation = [
  idParam,
  body('skillId').optional().isInt({ min: 1 }).toInt(),
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('evidenceType').optional().isIn(evidenceTypes),
  body('url').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 500 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('issuedBy').optional({ nullable: true }).trim().isLength({ max: 150 }),
  body('issuedAt').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  validateRequest,
];
