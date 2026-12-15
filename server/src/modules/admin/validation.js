import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';
import { ROLES } from '../../utils/constants.js';

const allRoles = Object.values(ROLES);

export const listUsersValidation = [
  query('search').optional().trim().isLength({ max: 150 }),
  query('role').optional().isIn(allRoles),
  query('isActive').optional().isIn(['true', 'false', '1', '0']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  validateRequest,
];

export const userIdValidation = [param('id').isInt({ min: 1 }), validateRequest];

export const createUserValidation = [
  body('fullName').trim().isLength({ min: 2, max: 150 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8, max: 72 }),
  body('role').isIn([ROLES.STUDENT, ROLES.LECTURER, ROLES.MENTOR, ROLES.UNIVERSITY_ADMIN]),
  body('universityId').optional({ nullable: true }).isInt({ min: 1 }),
  body('facultyId').optional({ nullable: true }).isInt({ min: 1 }),
  body('departmentId').optional({ nullable: true }).isInt({ min: 1 }),
  body('academicYear').optional({ nullable: true }).trim().isLength({ max: 30 }),
  body('studentId').optional({ nullable: true }).trim().isLength({ max: 60 }),
  body('careerInterest').optional({ nullable: true }).trim().isLength({ max: 150 }),
  validateRequest,
];

export const updateUserValidation = [
  param('id').isInt({ min: 1 }),
  body('fullName').optional().trim().isLength({ min: 2, max: 150 }),
  body('role').optional().isIn(allRoles),
  body('universityId').optional({ nullable: true }).isInt({ min: 1 }),
  body('facultyId').optional({ nullable: true }).isInt({ min: 1 }),
  body('departmentId').optional({ nullable: true }).isInt({ min: 1 }),
  body('academicYear').optional({ nullable: true }).trim().isLength({ max: 30 }),
  body('studentId').optional({ nullable: true }).trim().isLength({ max: 60 }),
  body('isActive').optional().isBoolean(),
  validateRequest,
];

export const universityValidation = [
  param('id').optional().isInt({ min: 1 }),
  body('name').trim().isLength({ min: 2, max: 180 }),
  body('shortName').trim().isLength({ min: 2, max: 40 }),
  body('country').optional().trim().isLength({ max: 80 }),
  body('city').optional({ nullable: true }).trim().isLength({ max: 80 }),
  validateRequest,
];

export const facultyValidation = [
  param('id').optional().isInt({ min: 1 }),
  body('universityId').isInt({ min: 1 }),
  body('name').trim().isLength({ min: 2, max: 180 }),
  body('code').trim().isLength({ min: 1, max: 30 }),
  validateRequest,
];

export const departmentValidation = [
  param('id').optional().isInt({ min: 1 }),
  body('facultyId').isInt({ min: 1 }),
  body('name').trim().isLength({ min: 2, max: 180 }),
  body('code').trim().isLength({ min: 1, max: 30 }),
  validateRequest,
];

export const settingValidation = [
  param('key').trim().isLength({ min: 2, max: 100 }),
  body('value').optional({ nullable: true }).isLength({ max: 4000 }),
  validateRequest,
];
