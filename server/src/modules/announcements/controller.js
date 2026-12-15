import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import * as service from './service.js';

export const listAnnouncements = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listAnnouncements(req.user, req.query);
  return paginated(res, items, pagination);
});

export const getAnnouncement = asyncHandler(async (req, res) => success(res, await service.getAnnouncement(req.user, req.params.id)));

export const createAnnouncement = asyncHandler(async (req, res) => {
  const result = await service.createAnnouncement(req.user, req.body);
  return success(res, result, 'Announcement created', 201);
});

export const updateAnnouncement = asyncHandler(async (req, res) => {
  const result = await service.updateAnnouncement(req.user, req.params.id, req.body);
  return success(res, result, 'Announcement updated');
});

export const deleteAnnouncement = asyncHandler(async (req, res) => {
  const result = await service.deleteAnnouncement(req.user, req.params.id);
  return success(res, result, 'Announcement deleted');
});

export const markRead = asyncHandler(async (req, res) => {
  const result = await service.markRead(req.user, req.params.id);
  return success(res, result, 'Announcement marked as read');
});
