import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';
import { PROJECT_STATUSES, TASK_PRIORITIES } from '../../utils/constants.js';

const idParam = param('id').isInt({ min: 1 }).withMessage('A valid project id is required').toInt();
const taskIdParam = param('taskId').isInt({ min: 1 }).withMessage('A valid task id is required').toInt();
const milestoneIdParam = param('milestoneId').isInt({ min: 1 }).withMessage('A valid milestone id is required').toInt();
const documentIdParam = param('documentId').isInt({ min: 1 }).withMessage('A valid document id is required').toInt();

export const idValidation = [idParam, validateRequest];

export const listProjectsValidation = [
  query('search').optional().trim().isLength({ max: 100 }),
  query('status').optional().isIn(PROJECT_STATUSES),
  query('category').optional().trim().isLength({ max: 60 }),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const createProjectValidation = [
  body('title').trim().notEmpty().withMessage('Project title is required').isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('category').optional({ nullable: true }).trim().isLength({ max: 60 }),
  body('status').optional().isIn(PROJECT_STATUSES),
  body('visibility').optional().isIn(['public', 'private']),
  body('startDate').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('startDate must be a valid date'),
  body('endDate').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('endDate must be a valid date'),
  body('repositoryUrl').optional({ nullable: true, checkFalsy: true }).isURL().withMessage('repositoryUrl must be a valid URL'),
  body('liveUrl').optional({ nullable: true, checkFalsy: true }).isURL().withMessage('liveUrl must be a valid URL'),
  validateRequest,
];

export const updateProjectValidation = [
  idParam,
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('category').optional({ nullable: true }).trim().isLength({ max: 60 }),
  body('status').optional().isIn(PROJECT_STATUSES),
  body('visibility').optional().isIn(['public', 'private']),
  body('startDate').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('endDate').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('repositoryUrl').optional({ nullable: true, checkFalsy: true }).isURL(),
  body('liveUrl').optional({ nullable: true, checkFalsy: true }).isURL(),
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

export const taskIdValidation = [taskIdParam, validateRequest];

export const createTaskValidation = [
  idParam,
  body('title').trim().notEmpty().withMessage('Task title is required').isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('assigneeId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('status').optional().isIn(['todo', 'in_progress', 'done']),
  body('priority').optional().isIn(TASK_PRIORITIES),
  body('dueAt').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  validateRequest,
];

export const updateTaskValidation = [
  taskIdParam,
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('assigneeId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('status').optional().isIn(['todo', 'in_progress', 'done']),
  body('priority').optional().isIn(TASK_PRIORITIES),
  body('dueAt').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  validateRequest,
];

export const milestoneIdValidation = [milestoneIdParam, validateRequest];

export const createMilestoneValidation = [
  idParam,
  body('title').trim().notEmpty().withMessage('Milestone title is required').isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('status').optional().isIn(['pending', 'completed']),
  body('dueAt').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  validateRequest,
];

export const updateMilestoneValidation = [
  milestoneIdParam,
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('status').optional().isIn(['pending', 'completed']),
  body('dueAt').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  validateRequest,
];

export const documentIdValidation = [documentIdParam, validateRequest];

export const createDocumentValidation = [
  idParam,
  body('title').trim().notEmpty().withMessage('Document title is required').isLength({ max: 200 }),
  body('url').optional({ nullable: true, checkFalsy: true }).isURL().withMessage('url must be a valid URL'),
  validateRequest,
];
