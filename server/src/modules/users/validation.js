import { body } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';

export const updateProfileValidation = [
  body('fullName').optional().trim().isLength({ min: 2, max: 150 }),
  body('universityId').optional({ nullable: true }).isInt({ min: 1 }),
  body('facultyId').optional({ nullable: true }).isInt({ min: 1 }),
  body('departmentId').optional({ nullable: true }).isInt({ min: 1 }),
  body('degreeProgram').optional({ nullable: true }).trim().isLength({ max: 150 }),
  body('academicYear').optional({ nullable: true }).trim().isLength({ max: 30 }),
  body('studentId').optional({ nullable: true }).trim().isLength({ max: 60 }),
  body('careerInterest').optional({ nullable: true }).trim().isLength({ max: 150 }),
  body('bio').optional({ nullable: true }).trim().isLength({ max: 1000 }),
  body('phone').optional({ nullable: true }).trim().isLength({ max: 40 }),
  validateRequest,
];

export const updateSettingsValidation = [
  body('theme').optional().isIn(['light', 'dark']),
  body('emailNotifications').optional().isBoolean(),
  body('deadlineReminders').optional().isBoolean(),
  body('opportunityAlerts').optional().isBoolean(),
  body('announcementAlerts').optional().isBoolean(),
  body('profilePublic').optional().isBoolean(),
  body('aiDataSharing').optional().isBoolean(),
  body('weeklyStudyGoalHours').optional().isInt({ min: 1, max: 80 }),
  validateRequest,
];

export const changePasswordValidation = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 8, max: 72 }).withMessage('New password must be between 8 and 72 characters'),
  validateRequest,
];
