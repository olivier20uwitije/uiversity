import { body, param } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';

const userIdParam = param('userId').isInt({ min: 1 }).withMessage('A valid user id is required').toInt();
const itemIdParam = param('id').isInt({ min: 1 }).withMessage('A valid portfolio item id is required').toInt();

export const userIdValidation = [userIdParam, validateRequest];

export const itemIdValidation = [itemIdParam, validateRequest];

export const createItemValidation = [
  body('itemType').isIn(['achievement', 'certificate', 'project', 'link', 'document']).withMessage('Invalid portfolio item type'),
  body('title').trim().notEmpty().withMessage('Item title is required').isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('url').optional({ nullable: true, checkFalsy: true }).isURL().withMessage('url must be a valid URL'),
  body('displayOrder').optional().isInt({ min: 0 }).toInt(),
  body('visibility').optional().isIn(['public', 'private']),
  validateRequest,
];

export const updateItemValidation = [
  itemIdParam,
  body('itemType').optional().isIn(['achievement', 'certificate', 'project', 'link', 'document']),
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('url').optional({ nullable: true }).isURL().withMessage('url must be a valid URL'),
  body('displayOrder').optional().isInt({ min: 0 }).toInt(),
  body('visibility').optional().isIn(['public', 'private']),
  validateRequest,
];

export const privacyValidation = [
  body('profilePublic').isBoolean().withMessage('profilePublic must be a boolean').toBoolean(),
  validateRequest,
];
