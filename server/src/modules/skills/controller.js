import { asyncHandler } from '../../utils/asyncHandler.js';
import { success } from '../../utils/response.js';
import * as service from './service.js';

export const catalog = asyncHandler(async (req, res) => {
  const data = await service.listCatalog(req.user.id, req.query);
  return success(res, data);
});

export const profile = asyncHandler(async (req, res) => {
  const data = await service.getProfile(req.user.id);
  return success(res, data);
});

export const upsertSkill = asyncHandler(async (req, res) => {
  const data = await service.upsertUserSkill(req.user.id, req.body);
  return success(res, data, 'Skill saved');
});

export const removeSkill = asyncHandler(async (req, res) => {
  const data = await service.removeUserSkill(req.user.id, req.params.skillId);
  return success(res, data, 'Skill removed');
});

export const gap = asyncHandler(async (req, res) => {
  const data = await service.getSkillGap(req.user.id, req.query.careerProfileId);
  return success(res, data);
});

export const listGoals = asyncHandler(async (req, res) => {
  const data = await service.listGoals(req.user.id);
  return success(res, data);
});

export const createGoal = asyncHandler(async (req, res) => {
  const data = await service.createGoal(req.user.id, req.body);
  return success(res, data, 'Goal created', 201);
});

export const updateGoal = asyncHandler(async (req, res) => {
  const data = await service.updateGoal(req.user.id, req.params.id, req.body);
  return success(res, data, 'Goal updated');
});

export const deleteGoal = asyncHandler(async (req, res) => {
  const data = await service.deleteGoal(req.user.id, req.params.id);
  return success(res, data, 'Goal deleted');
});

export const listEvidence = asyncHandler(async (req, res) => {
  const data = await service.listEvidence(req.user.id);
  return success(res, data);
});

export const createEvidence = asyncHandler(async (req, res) => {
  const data = await service.createEvidence(req.user.id, req.body);
  return success(res, data, 'Evidence submitted', 201);
});

export const updateEvidence = asyncHandler(async (req, res) => {
  const data = await service.updateEvidence(req.user.id, req.params.id, req.body);
  return success(res, data, 'Evidence updated');
});

export const deleteEvidence = asyncHandler(async (req, res) => {
  const data = await service.deleteEvidence(req.user.id, req.params.id);
  return success(res, data, 'Evidence deleted');
});

export const charts = asyncHandler(async (req, res) => {
  const data = await service.getCharts(req.user.id);
  return success(res, data);
});
