import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import * as service from './service.js';

export const overview = asyncHandler(async (req, res) => success(res, await service.overview(req.user.id)));

export const listExpenses = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listExpenses(req.user.id, req.query);
  return paginated(res, items, pagination);
});

export const getExpense = asyncHandler(async (req, res) => success(res, await service.getExpense(req.user.id, req.params.id)));

export const createExpense = asyncHandler(async (req, res) => {
  const result = await service.createExpense(req.user.id, req.body);
  return success(res, result, 'Expense added', 201);
});

export const updateExpense = asyncHandler(async (req, res) => {
  const result = await service.updateExpense(req.user.id, req.params.id, req.body);
  return success(res, result, 'Expense updated');
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const result = await service.deleteExpense(req.user.id, req.params.id);
  return success(res, result, 'Expense deleted');
});

export const getBudget = asyncHandler(async (req, res) => success(res, await service.getBudget(req.user.id, req.query.month)));

export const saveBudget = asyncHandler(async (req, res) => {
  const result = await service.saveBudget(req.user.id, req.body);
  return success(res, result, 'Budget saved', 201);
});

export const updateBudget = asyncHandler(async (req, res) => {
  const result = await service.updateBudget(req.user.id, req.params.id, req.body);
  return success(res, result, 'Budget updated');
});

export const listSavings = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listSavings(req.user.id, req.query);
  return paginated(res, items, pagination);
});

export const getSavings = asyncHandler(async (req, res) => success(res, await service.getSavings(req.user.id, req.params.id)));

export const createSavings = asyncHandler(async (req, res) => {
  const result = await service.createSavings(req.user.id, req.body);
  return success(res, result, 'Savings goal created', 201);
});

export const updateSavings = asyncHandler(async (req, res) => {
  const result = await service.updateSavings(req.user.id, req.params.id, req.body);
  return success(res, result, 'Savings goal updated');
});

export const deleteSavings = asyncHandler(async (req, res) => {
  const result = await service.deleteSavings(req.user.id, req.params.id);
  return success(res, result, 'Savings goal deleted');
});
