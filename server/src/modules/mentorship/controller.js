import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import * as service from './service.js';

export const listMentors = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listMentors(req.query);
  return paginated(res, items, pagination);
});

export const getMentor = asyncHandler(async (req, res) => success(res, await service.getMentor(req.params.id)));

export const saveProfile = asyncHandler(async (req, res) => {
  const result = await service.saveProfile(req.user, req.body);
  return success(res, result, 'Mentor profile saved');
});

export const listRequests = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listRequests(req.user, req.query);
  return paginated(res, items, pagination);
});

export const sendRequest = asyncHandler(async (req, res) => {
  const result = await service.sendRequest(req.user, req.params.mentorId, req.body);
  return success(res, result, 'Mentorship request sent', 201);
});

export const acceptRequest = asyncHandler(async (req, res) => {
  const result = await service.acceptRequest(req.user, req.params.id);
  return success(res, result, 'Mentorship request accepted');
});

export const declineRequest = asyncHandler(async (req, res) => {
  const result = await service.declineRequest(req.user, req.params.id);
  return success(res, result, 'Mentorship request declined');
});

export const completeRequest = asyncHandler(async (req, res) => {
  const result = await service.completeRequest(req.user, req.params.id);
  return success(res, result, 'Mentorship completed');
});

export const listSessions = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listSessions(req.user, req.query);
  return paginated(res, items, pagination);
});

export const createSession = asyncHandler(async (req, res) => {
  const result = await service.createSession(req.user, req.params.id, req.body);
  return success(res, result, 'Session scheduled', 201);
});

export const updateSession = asyncHandler(async (req, res) => {
  const result = await service.updateSession(req.user, req.params.id, req.body);
  return success(res, result, 'Session updated');
});

export const deleteSession = asyncHandler(async (req, res) => {
  const result = await service.deleteSession(req.user, req.params.id);
  return success(res, result, 'Session deleted');
});
