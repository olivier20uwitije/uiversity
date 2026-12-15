import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';
import { REPORT_STATUSES } from '../../utils/constants.js';

const postIdParam = param('id').isInt({ min: 1 }).withMessage('A valid post id is required').toInt();
const commentIdParam = param('id').isInt({ min: 1 }).withMessage('A valid comment id is required').toInt();
const reportIdParam = param('id').isInt({ min: 1 }).withMessage('A valid report id is required').toInt();

export const listPostsValidation = [
  query('groupId').optional().isInt({ min: 1 }).toInt(),
  query('search').optional().trim().isLength({ max: 100 }),
  query('sort').optional().isIn(['recent', 'popular']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const postIdValidation = [postIdParam, validateRequest];

export const createPostValidation = [
  body('title').optional({ nullable: true }).trim().isLength({ max: 200 }),
  body('body').trim().notEmpty().withMessage('Post body is required').isLength({ max: 10000 }),
  body('groupId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('visibility').optional().isIn(['university', 'all', 'group']),
  validateRequest,
];

export const updatePostValidation = [
  postIdParam,
  body('title').optional({ nullable: true }).trim().isLength({ max: 200 }),
  body('body').optional().trim().notEmpty().isLength({ max: 10000 }),
  body('visibility').optional().isIn(['university', 'all', 'group']),
  validateRequest,
];

export const createCommentValidation = [
  postIdParam,
  body('body').trim().notEmpty().withMessage('Comment body is required').isLength({ max: 5000 }),
  body('parentId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  validateRequest,
];

export const commentIdValidation = [commentIdParam, validateRequest];

export const updateCommentValidation = [
  commentIdParam,
  body('body').trim().notEmpty().withMessage('Comment body is required').isLength({ max: 5000 }),
  validateRequest,
];

export const reactValidation = [
  postIdParam,
  body('reactionType').isIn(['like', 'insightful', 'support']).withMessage('Invalid reaction type'),
  validateRequest,
];

export const createReportValidation = [
  body('targetType').isIn(['post', 'comment']).withMessage('Invalid report target type'),
  body('targetId').isInt({ min: 1 }).withMessage('A valid target id is required').toInt(),
  body('reason').trim().notEmpty().withMessage('Report reason is required').isLength({ max: 200 }),
  validateRequest,
];

export const listReportsValidation = [
  query('status').optional().isIn(['open', ...REPORT_STATUSES]),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const updateReportValidation = [
  reportIdParam,
  body('status').isIn(['open', ...REPORT_STATUSES]).withMessage('Invalid report status'),
  validateRequest,
];
