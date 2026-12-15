import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';

const idParam = param('id').isInt({ min: 1 }).withMessage('A valid study group id is required').toInt();

export const idValidation = [idParam, validateRequest];

export const listGroupsValidation = [
  query('search').optional().trim().isLength({ max: 100 }),
  query('courseId').optional().isInt({ min: 1 }).toInt(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const createGroupValidation = [
  body('name').trim().notEmpty().withMessage('Group name is required').isLength({ max: 180 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('courseId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('visibility').optional().isIn(['public', 'private']),
  validateRequest,
];

export const updateGroupValidation = [
  idParam,
  body('name').optional().trim().notEmpty().isLength({ max: 180 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('courseId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('visibility').optional().isIn(['public', 'private']),
  validateRequest,
];

export const inviteValidation = [
  idParam,
  body('inviteeId').isInt({ min: 1 }).withMessage('A valid invitee id is required').toInt(),
  validateRequest,
];

export const invitationIdValidation = [
  param('id').isInt({ min: 1 }).withMessage('A valid invitation id is required').toInt(),
  validateRequest,
];

export const createPostValidation = [
  idParam,
  body('body').trim().notEmpty().withMessage('Post body is required').isLength({ max: 10000 }),
  validateRequest,
];
