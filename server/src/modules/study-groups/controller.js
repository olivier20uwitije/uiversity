import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import * as service from './service.js';

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listGroups(req.user, req.query);
  return paginated(res, items, pagination);
});

export const details = asyncHandler(async (req, res) => success(res, await service.getGroupDetails(req.user, req.params.id)));

export const create = asyncHandler(async (req, res) => {
  const result = await service.createGroup(req.user, req.body);
  return success(res, result, 'Study group created', 201);
});

export const update = asyncHandler(async (req, res) => {
  const result = await service.updateGroup(req.user, req.params.id, req.body);
  return success(res, result, 'Study group updated');
});

export const remove = asyncHandler(async (req, res) => {
  const result = await service.deleteGroup(req.user, req.params.id);
  return success(res, result, 'Study group deleted');
});

export const join = asyncHandler(async (req, res) => {
  const result = await service.joinGroup(req.user, req.params.id);
  return success(res, result, 'Joined study group');
});

export const invite = asyncHandler(async (req, res) => {
  const result = await service.inviteUser(req.user, req.params.id, req.body.inviteeId);
  return success(res, result, 'Invitation sent', 201);
});

export const listInvitations = asyncHandler(async (req, res) => success(res, await service.listInvitations(req.user.id)));

export const acceptInvitation = asyncHandler(async (req, res) => {
  const result = await service.respondInvitation(req.user.id, req.params.id, true);
  return success(res, result, 'Invitation accepted');
});

export const declineInvitation = asyncHandler(async (req, res) => {
  const result = await service.respondInvitation(req.user.id, req.params.id, false);
  return success(res, result, 'Invitation declined');
});

export const listPosts = asyncHandler(async (req, res) => success(res, await service.listPosts(req.user, req.params.id)));

export const createPost = asyncHandler(async (req, res) => {
  const result = await service.createPost(req.user, req.params.id, req.body);
  return success(res, result, 'Post created', 201);
});
