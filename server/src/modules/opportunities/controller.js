import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import * as service from './service.js';

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listOpportunities(req.user, req.query);
  return paginated(res, items, pagination);
});

export const details = asyncHandler(async (req, res) => {
  const data = await service.getOpportunity(req.user, req.params.id);
  return success(res, data);
});

export const save = asyncHandler(async (req, res) => {
  const data = await service.saveOpportunity(req.user.id, req.params.id);
  return success(res, data, 'Opportunity saved');
});

export const unsave = asyncHandler(async (req, res) => {
  const data = await service.unsaveOpportunity(req.user.id, req.params.id);
  return success(res, data, 'Opportunity removed from saved');
});

export const apply = asyncHandler(async (req, res) => {
  const data = await service.applyOpportunity(req.user.id, req.params.id, req.body);
  return success(res, data, 'Application submitted', 201);
});

export const updateApplication = asyncHandler(async (req, res) => {
  const data = await service.updateApplication(req.user.id, req.params.applicationId, req.body);
  return success(res, data, 'Application updated');
});

export const listApplications = asyncHandler(async (req, res) => {
  const data = await service.listApplications(req.user.id);
  return success(res, data);
});

export const create = asyncHandler(async (req, res) => {
  const data = await service.createOpportunity(req.user.id, req.body);
  return success(res, data, 'Opportunity created', 201);
});

export const update = asyncHandler(async (req, res) => {
  const data = await service.updateOpportunity(req.params.id, req.body);
  return success(res, data, 'Opportunity updated');
});

export const remove = asyncHandler(async (req, res) => {
  const data = await service.deleteOpportunity(req.params.id);
  return success(res, data, 'Opportunity deleted');
});

export const recommendations = asyncHandler(async (req, res) => {
  const data = await service.getRecommendations(req.user);
  return success(res, data);
});
