import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import * as service from './service.js';

export const listConversations = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listConversations(req.user.id, req.query);
  return paginated(res, items, pagination);
});

export const createConversation = asyncHandler(async (req, res) => {
  const result = await service.createConversation(req.user.id, req.body);
  return success(res, result, 'Conversation created', 201);
});

export const getConversation = asyncHandler(async (req, res) => success(res, await service.getConversation(req.user.id, req.params.id)));

export const deleteConversation = asyncHandler(async (req, res) => {
  const result = await service.deleteConversation(req.user.id, req.params.id);
  return success(res, result, 'Conversation deleted');
});

export const chat = asyncHandler(async (req, res) => success(res, await service.chat(req.user.id, req.body)));

export const summarize = asyncHandler(async (req, res) => success(res, await service.summarize(req.user.id, req.body)));

export const practiceQuestions = asyncHandler(async (req, res) => success(res, await service.practiceQuestions(req.user.id, req.body)));

export const flashcards = asyncHandler(async (req, res) => success(res, await service.flashcards(req.user.id, req.body)));

export const listBookmarks = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listMaterialBookmarks(req.user.id, req.query);
  return paginated(res, items, pagination);
});

export const addBookmark = asyncHandler(async (req, res) => {
  const result = await service.addBookmark(req.user.id, req.body);
  return success(res, result, 'Bookmark added', 201);
});

export const removeBookmark = asyncHandler(async (req, res) => {
  const result = await service.removeBookmark(req.user.id, req.params.targetType, req.params.targetId);
  return success(res, result, 'Bookmark removed');
});

export const listResources = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listResources(req.user.id, req.query);
  return paginated(res, items, pagination);
});

export const listHistory = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listHistory(req.user.id, req.query);
  return paginated(res, items, pagination);
});

export const createHistory = asyncHandler(async (req, res) => {
  const result = await service.createHistory(req.user.id, req.body);
  return success(res, result, 'Activity recorded', 201);
});

export const status = asyncHandler(async (req, res) => success(res, service.getStatus()));
