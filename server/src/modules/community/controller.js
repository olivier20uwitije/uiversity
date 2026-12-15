import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import * as service from './service.js';

export const listPosts = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listPosts(req.user, req.query);
  return paginated(res, items, pagination);
});

export const getPost = asyncHandler(async (req, res) => success(res, await service.getPost(req.user, req.params.id)));

export const createPost = asyncHandler(async (req, res) => {
  const result = await service.createPost(req.user, req.body);
  return success(res, result, 'Post created', 201);
});

export const updatePost = asyncHandler(async (req, res) => {
  const result = await service.updatePost(req.user, req.params.id, req.body);
  return success(res, result, 'Post updated');
});

export const deletePost = asyncHandler(async (req, res) => {
  const result = await service.deletePost(req.user, req.params.id);
  return success(res, result, 'Post deleted');
});

export const createComment = asyncHandler(async (req, res) => {
  const result = await service.createComment(req.user, req.params.id, req.body);
  return success(res, result, 'Comment added', 201);
});

export const updateComment = asyncHandler(async (req, res) => {
  const result = await service.updateComment(req.user, req.params.id, req.body);
  return success(res, result, 'Comment updated');
});

export const deleteComment = asyncHandler(async (req, res) => {
  const result = await service.deleteComment(req.user, req.params.id);
  return success(res, result, 'Comment deleted');
});

export const react = asyncHandler(async (req, res) => {
  const result = await service.react(req.user, req.params.id, req.body.reactionType);
  return success(res, result, 'Reaction saved');
});

export const unreact = asyncHandler(async (req, res) => {
  const result = await service.unreact(req.user, req.params.id);
  return success(res, result, 'Reaction removed');
});

export const createReport = asyncHandler(async (req, res) => {
  const result = await service.createReport(req.user, req.body);
  return success(res, result, 'Report submitted', 201);
});

export const listReports = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listReports(req.query);
  return paginated(res, items, pagination);
});

export const updateReport = asyncHandler(async (req, res) => {
  const result = await service.updateReport(req.user, req.params.id, req.body.status);
  return success(res, result, 'Report updated');
});
