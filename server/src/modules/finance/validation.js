import { body, param, query } from 'express-validator';
import { validateRequest } from '../../middleware/validateRequest.js';
import { EXPENSE_CATEGORIES } from '../../utils/constants.js';

const idParam = (message) => param('id').isInt({ min: 1 }).withMessage(message).toInt();
const monthRule = /^\d{4}-(0[1-9]|1[0-2])$/;
const dateRule = /^\d{4}-\d{2}-\d{2}$/;

export const expenseIdValidation = [idParam('A valid expense id is required'), validateRequest];

export const listExpensesValidation = [
  query('search').optional().trim().isLength({ max: 100 }),
  query('category').optional().isIn(EXPENSE_CATEGORIES),
  query('from').optional().matches(dateRule).withMessage('from must be a YYYY-MM-DD date'),
  query('to').optional().matches(dateRule).withMessage('to must be a YYYY-MM-DD date'),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const createExpenseValidation = [
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0').toFloat(),
  body('category').isIn(EXPENSE_CATEGORIES).withMessage('Invalid expense category'),
  body('description').optional({ nullable: true }).trim().isLength({ max: 200 }),
  body('spentAt').isISO8601().withMessage('A valid spent date is required').toDate(),
  body('budgetId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  validateRequest,
];

export const updateExpenseValidation = [
  idParam('A valid expense id is required'),
  body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than 0').toFloat(),
  body('category').optional().isIn(EXPENSE_CATEGORIES).withMessage('Invalid expense category'),
  body('description').optional({ nullable: true }).trim().isLength({ max: 200 }),
  body('spentAt').optional().isISO8601().toDate(),
  body('budgetId').optional({ nullable: true }).isInt({ min: 1 }).toInt(),
  validateRequest,
];

export const budgetQueryValidation = [
  query('month').optional().matches(monthRule).withMessage('month must use YYYY-MM format'),
  validateRequest,
];

const budgetBodyRules = (required) => [
  body('month')[required ? 'exists' : 'optional']().matches(monthRule).withMessage('month must use YYYY-MM format'),
  body('totalLimit')[required ? 'exists' : 'optional']().isFloat({ gt: 0 }).withMessage('Total limit must be greater than 0').toFloat(),
  body('categories').optional().isArray().withMessage('categories must be an array'),
  body('categories.*.category').optional().isIn(EXPENSE_CATEGORIES).withMessage('Invalid expense category'),
  body('categories.*.limitAmount').optional().isFloat({ gt: 0 }).withMessage('Category limit must be greater than 0').toFloat(),
];

export const createBudgetValidation = [...budgetBodyRules(true), validateRequest];

export const budgetIdValidation = [idParam('A valid budget id is required'), validateRequest];

export const updateBudgetValidation = [
  idParam('A valid budget id is required'),
  ...budgetBodyRules(false),
  validateRequest,
];

export const listSavingsValidation = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validateRequest,
];

export const savingsIdValidation = [idParam('A valid savings goal id is required'), validateRequest];

export const createSavingsValidation = [
  body('title').trim().notEmpty().withMessage('A savings goal title is required').isLength({ max: 180 }),
  body('targetAmount').isFloat({ gt: 0 }).withMessage('Target amount must be greater than 0').toFloat(),
  body('currentAmount').optional().isFloat({ min: 0 }).withMessage('Current amount cannot be negative').toFloat(),
  body('targetDate').optional({ nullable: true }).isISO8601().toDate(),
  body('status').optional().isIn(['active', 'completed', 'paused']),
  validateRequest,
];

export const updateSavingsValidation = [
  idParam('A valid savings goal id is required'),
  body('title').optional().trim().notEmpty().isLength({ max: 180 }),
  body('targetAmount').optional().isFloat({ gt: 0 }).withMessage('Target amount must be greater than 0').toFloat(),
  body('currentAmount').optional().isFloat({ min: 0 }).withMessage('Current amount cannot be negative').toFloat(),
  body('targetDate').optional({ nullable: true }).isISO8601().toDate(),
  body('status').optional().isIn(['active', 'completed', 'paused']),
  validateRequest,
];
