import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as controller from './controller.js';
import {
  listExpensesValidation,
  expenseIdValidation,
  createExpenseValidation,
  updateExpenseValidation,
  budgetQueryValidation,
  createBudgetValidation,
  budgetIdValidation,
  updateBudgetValidation,
  listSavingsValidation,
  savingsIdValidation,
  createSavingsValidation,
  updateSavingsValidation,
} from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/overview', controller.overview);

router.get('/expenses', listExpensesValidation, controller.listExpenses);
router.get('/expenses/:id', expenseIdValidation, controller.getExpense);
router.post('/expenses', createExpenseValidation, controller.createExpense);
router.put('/expenses/:id', updateExpenseValidation, controller.updateExpense);
router.delete('/expenses/:id', expenseIdValidation, controller.deleteExpense);

router.get('/budget', budgetQueryValidation, controller.getBudget);
router.post('/budget', createBudgetValidation, controller.saveBudget);
router.put('/budget/:id', updateBudgetValidation, controller.updateBudget);

router.get('/savings', listSavingsValidation, controller.listSavings);
router.get('/savings/:id', savingsIdValidation, controller.getSavings);
router.post('/savings', createSavingsValidation, controller.createSavings);
router.put('/savings/:id', updateSavingsValidation, controller.updateSavings);
router.delete('/savings/:id', savingsIdValidation, controller.deleteSavings);

export default router;
