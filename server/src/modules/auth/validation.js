import { body } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';
import { ROLES } from '../../utils/constants.js';

export const registerValidation = [
  body('fullName').trim().isLength({ min: 2, max: 150 }).withMessage('Full name must be between 2 and 150 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address'),
  body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be between 8 and 72 characters'),
  body('role').optional().isIn([ROLES.STUDENT, ROLES.MENTOR]).withMessage('Only student and mentor registrations are public'),
  body('universityId').optional({ nullable: true }).isInt({ min: 1 }).withMessage('Select a valid university'),
  body('facultyId').optional({ nullable: true }).isInt({ min: 1 }).withMessage('Select a valid faculty'),
  body('departmentId').optional({ nullable: true }).isInt({ min: 1 }).withMessage('Select a valid department'),
  body('degreeProgram').optional({ nullable: true }).trim().isLength({ max: 150 }),
  body('academicYear').optional({ nullable: true }).trim().isLength({ max: 30 }),
  body('studentId').optional({ nullable: true }).trim().isLength({ max: 60 }),
  body('careerInterest').optional({ nullable: true }).trim().isLength({ max: 150 }),
  validateRequest,
];

export const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address'),
  body('password').notEmpty().withMessage('Password is required'),
  validateRequest,
];

export const forgotPasswordValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address'),
  validateRequest,
];

export const resetPasswordValidation = [
  body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be between 8 and 72 characters'),
  validateRequest,
];
