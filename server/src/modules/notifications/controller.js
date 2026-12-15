import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import * as service from './service.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { items, pagination, unreadCount } = await service.listNotifications(req.user.id, req.query);
  return paginated(res, items, { ...pagination, unreadCount });
});

export const unreadCount = asyncHandler(async (req, res) => success(res, await service.unreadCount(req.user.id)));

export const markRead = asyncHandler(async (req, res) => {
  const result = await service.markRead(req.user.id, req.params.id);
  return success(res, result, 'Notification marked as read');
});

export const readAll = asyncHandler(async (req, res) => {
  const result = await service.readAll(req.user.id);
  return success(res, result, 'All notifications marked as read');
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const result = await service.deleteNotification(req.user.id, req.params.id);
  return success(res, result, 'Notification deleted');
});

export const testNotification = asyncHandler(async (req, res) => {
  const result = await service.createTestNotification(req.user, req.body);
  return success(res, result, 'Test notification sent', 201);
});
