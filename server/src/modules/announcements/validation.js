import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';

const idParam = param('id').isInt({ min: 1 }).withMessage('A valid announcement id is required').toInt();
const audiences = ['all', 'university', 'faculty', 'department'];

const targetRules = () => [
  body('universityId').if(body('audience').equals('university')).isInt({ min: 1 }).withMessage('A university is required for university announcements').toInt(),
  body('facultyId').if(body('audience').equals('faculty')).isInt({ min: 1 }).withMessage('A faculty is required for faculty announcements').toInt(),
  body('departmentId').if(body('audience').equals('department')).isInt({ min: 1 }).withMessage('A department is required for department announcements').toInt(),
];

export const listAnnouncementsValidation = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const announcementIdValidation = [idParam, validateRequest];

export const createAnnouncementValidation = [
  body('title').trim().notEmpty().withMessage('An announcement title is required').isLength({ max: 200 }),
  body('body').trim().notEmpty().withMessage('An announcement body is required').isLength({ max: 10000 }),
  body('audience').isIn(audiences).withMessage('Invalid audience'),
  ...targetRules(),
  body('publishedAt').optional({ nullable: true }).isISO8601().toDate(),
  validateRequest,
];

export const updateAnnouncementValidation = [
  idParam,
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('body').optional().trim().notEmpty().isLength({ max: 10000 }),
  body('audience').optional().isIn(audiences),
  body('universityId').if(body('audience').equals('university')).optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('facultyId').if(body('audience').equals('faculty')).optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('departmentId').if(body('audience').equals('department')).optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  body('publishedAt').optional({ nullable: true }).isISO8601().toDate(),
  validateRequest,
];
