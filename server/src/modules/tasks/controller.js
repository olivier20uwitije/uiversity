import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import * as service from './service.js';

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listTasks(req.user.id, req.query);
  return paginated(res, items, pagination);
});

export const details = asyncHandler(async (req, res) => success(res, await service.getTask(req.user.id, req.params.id)));

export const create = asyncHandler(async (req, res) => {
  const result = await service.createTask(req.user.id, req.body);
  return success(res, result, 'Task created', 201);
});

export const update = asyncHandler(async (req, res) => {
  const result = await service.updateTask(req.user.id, req.params.id, req.body);
  return success(res, result, 'Task updated');
});

export const remove = asyncHandler(async (req, res) => {
  const result = await service.deleteTask(req.user.id, req.params.id);
  return success(res, result, 'Task deleted');
});

export const toggleComplete = asyncHandler(async (req, res) => {
  const result = await service.toggleComplete(req.user.id, req.params.id);
  return success(res, result, result.status === 'completed' ? 'Task completed' : 'Task reopened');
});
