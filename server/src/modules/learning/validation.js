import { body, param } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';

export const BOOKMARK_TARGET_TYPES = ['material', 'course', 'assignment', 'exam'];

export const createConversationValidation = [
  body('title').optional().trim().isLength({ max: 200 }),
  body('contextType').optional().isIn(['general', 'course', 'topic', 'exam', 'career']),
  validateRequest,
];

export const conversationIdValidation = [
  param('id').isInt({ min: 1 }).withMessage('A valid conversation id is required').toInt(),
  validateRequest,
];

export const chatValidation = [
  body('message').trim().notEmpty().withMessage('Message is required').isLength({ max: 4000 }),
  body('conversationId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('learningStyle').optional().isIn(['visual', 'auditory', 'reading', 'kinesthetic', 'balanced']),
  body('topic').optional().trim().isLength({ max: 200 }),
  validateRequest,
];

export const summarizeValidation = [
  body('content').trim().notEmpty().withMessage('Content is required').isLength({ max: 20000 }),
  body('topic').optional().trim().isLength({ max: 200 }),
  validateRequest,
];

export const practiceQuestionsValidation = [
  body('topic').trim().notEmpty().withMessage('Topic is required').isLength({ max: 200 }),
  body('count').optional().isInt({ min: 1, max: 20 }).toInt(),
  validateRequest,
];

export const flashcardsValidation = [
  body('topic').trim().notEmpty().withMessage('Topic is required').isLength({ max: 200 }),
  body('content').optional({ nullable: true }).trim().isLength({ max: 20000 }),
  validateRequest,
];

export const addBookmarkValidation = [
  body('targetType').isIn(BOOKMARK_TARGET_TYPES).withMessage('Unsupported bookmark type'),
  body('targetId').isInt({ min: 1 }).withMessage('A valid target id is required').toInt(),
  validateRequest,
];

export const removeBookmarkValidation = [
  param('targetType').isIn(BOOKMARK_TARGET_TYPES).withMessage('Unsupported bookmark type'),
  param('targetId').isInt({ min: 1 }).toInt(),
  validateRequest,
];

export const createHistoryValidation = [
  body('activityType').trim().notEmpty().withMessage('Activity type is required').isLength({ max: 40 }),
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('details').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  validateRequest,
];
