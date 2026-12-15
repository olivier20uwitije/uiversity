import { body, param } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';

const idParam = param('id').isInt({ min: 1 }).withMessage('A valid id is required').toInt();

export const idValidation = [idParam, validateRequest];

export const createCourseValidation = [
  body('universityId').isInt({ min: 1 }).withMessage('University is required').toInt(),
  body('code').trim().notEmpty().withMessage('Course code is required').isLength({ max: 40 }),
  body('title').trim().notEmpty().withMessage('Course title is required').isLength({ max: 180 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('departmentId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('lecturerId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('credits').optional().isInt({ min: 0, max: 30 }).toInt(),
  body('semester').optional({ nullable: true }).trim().isLength({ max: 30 }),
  body('academicYear').optional({ nullable: true }).trim().isLength({ max: 30 }),
  body('color').optional().trim().matches(/^#[0-9a-fA-F]{6}$/).withMessage('Color must be a hex value like #2563eb'),
  body('status').optional().isIn(['draft', 'published', 'archived']),
  validateRequest,
];

export const updateCourseValidation = [
  idParam,
  body('universityId').optional().isInt({ min: 1 }).toInt(),
  body('code').optional().trim().notEmpty().isLength({ max: 40 }),
  body('title').optional().trim().notEmpty().isLength({ max: 180 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('departmentId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('lecturerId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('credits').optional().isInt({ min: 0, max: 30 }).toInt(),
  body('semester').optional({ nullable: true }).trim().isLength({ max: 30 }),
  body('academicYear').optional({ nullable: true }).trim().isLength({ max: 30 }),
  body('color').optional().trim().matches(/^#[0-9a-fA-F]{6}$/),
  body('status').optional().isIn(['draft', 'published', 'archived']),
  validateRequest,
];

export const progressValidation = [
  idParam,
  body('progress').isInt({ min: 0, max: 100 }).withMessage('Progress must be between 0 and 100').toInt(),
  validateRequest,
];

export const createMaterialValidation = [
  idParam,
  body('title').trim().notEmpty().withMessage('Material title is required').isLength({ max: 200 }),
  body('materialType').optional().isIn(['note', 'slide', 'video', 'link', 'document', 'past_paper', 'other']),
  body('url').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 500 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('sortOrder').optional().isInt({ min: 0 }).toInt(),
  validateRequest,
];

export const materialIdValidation = [
  param('materialId').isInt({ min: 1 }).withMessage('A valid material id is required').toInt(),
  validateRequest,
];

export const createAssignmentValidation = [
  body('courseId').isInt({ min: 1 }).withMessage('Course is required').toInt(),
  body('title').trim().notEmpty().withMessage('Assignment title is required').isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 10000 }),
  body('dueAt').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('dueAt must be a valid date/time'),
  body('maxScore').optional().isFloat({ min: 0, max: 1000 }).toFloat(),
  body('status').optional().isIn(['draft', 'published', 'closed']),
  validateRequest,
];

export const updateAssignmentValidation = [
  idParam,
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 10000 }),
  body('dueAt').optional({ nullable: true, checkFalsy: true }).isISO8601(),
  body('maxScore').optional().isFloat({ min: 0, max: 1000 }).toFloat(),
  body('status').optional().isIn(['draft', 'published', 'closed']),
  validateRequest,
];

export const submitAssignmentValidation = [
  idParam,
  body('content').trim().notEmpty().withMessage('Submission content is required').isLength({ max: 20000 }),
  validateRequest,
];

export const createExamValidation = [
  body('courseId').isInt({ min: 1 }).withMessage('Course is required').toInt(),
  body('title').trim().notEmpty().withMessage('Exam title is required').isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('examDate').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('examDate must be YYYY-MM-DD'),
  body('startTime').optional({ nullable: true, checkFalsy: true }).matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('startTime must be HH:MM'),
  body('endTime').optional({ nullable: true, checkFalsy: true }).matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('endTime must be HH:MM'),
  body('location').optional({ nullable: true }).trim().isLength({ max: 150 }),
  validateRequest,
];

export const updateExamValidation = [
  idParam,
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('examDate').optional().matches(/^\d{4}-\d{2}-\d{2}$/),
  body('startTime').optional({ nullable: true, checkFalsy: true }).matches(/^\d{2}:\d{2}(:\d{2})?$/),
  body('endTime').optional({ nullable: true, checkFalsy: true }).matches(/^\d{2}:\d{2}(:\d{2})?$/),
  body('location').optional({ nullable: true }).trim().isLength({ max: 150 }),
  validateRequest,
];
