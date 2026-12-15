import { asyncHandler } from '../../utils/asyncHandler.js';
import { success } from '../../utils/response.js';
import * as service from './service.js';

export const listProfiles = asyncHandler(async (req, res) => {
  const data = await service.listProfiles();
  return success(res, data);
});

export const profileDetails = asyncHandler(async (req, res) => {
  const data = await service.getProfileDetails(req.params.id);
  return success(res, data);
});

export const roadmap = asyncHandler(async (req, res) => {
  const data = await service.getRoadmap(req.params.id);
  return success(res, data);
});

export const listGoals = asyncHandler(async (req, res) => {
  const data = await service.listGoals(req.user.id);
  return success(res, data);
});

export const createGoal = asyncHandler(async (req, res) => {
  const data = await service.createGoal(req.user.id, req.body);
  return success(res, data, 'Career goal saved', 201);
});

export const deleteGoal = asyncHandler(async (req, res) => {
  const data = await service.deleteGoal(req.user.id, req.params.id);
  return success(res, data, 'Career goal deleted');
});

export const recommendPath = asyncHandler(async (req, res) => {
  const data = await service.recommendPath(req.user.id, req.body.careerProfileId);
  return success(res, data);
});
