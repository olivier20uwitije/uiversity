import { query, queryOne } from '../../config/database.js';
import { notFound } from '../../utils/ApiError.js';
import { buildPagination, getPagination } from '../../utils/response.js';
import { boolValue } from '../../utils/constants.js';
import { createNotification } from '../../services/notificationService.js';

const NOTIFICATION_SELECT = `SELECT id, user_id AS userId, type, title, body, link, priority,
  is_read AS isRead, created_at AS createdAt, read_at AS readAt FROM notifications`;

const getUnreadCount = async (userId) => {
  const row = await queryOne('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0', [userId]);
  return Number(row.count);
};

const getOwnedNotification = async (userId, notificationId) => {
  const notification = await queryOne(`${NOTIFICATION_SELECT} WHERE id = ? AND user_id = ?`, [notificationId, userId]);
  if (!notification) throw notFound('Notification not found');
  return notification;
};

export async function listNotifications(userId, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['user_id = ?'];
  const params = [userId];
  if (filters.isRead !== undefined) {
    where.push('is_read = ?');
    params.push(boolValue(filters.isRead) ? 1 : 0);
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM notifications WHERE ${whereSql}`, params);
  const rows = await query(
    `${NOTIFICATION_SELECT} WHERE ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  const items = rows.map((row) => ({ ...row, isRead: Boolean(row.isRead) }));
  return {
    items,
    pagination: buildPagination(Number(countRow.total), page, limit),
    unreadCount: await getUnreadCount(userId),
  };
}

export async function unreadCount(userId) {
  return { unreadCount: await getUnreadCount(userId) };
}

export async function markRead(userId, notificationId) {
  await getOwnedNotification(userId, notificationId);
  await query('UPDATE notifications SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE id = ? AND user_id = ?', [notificationId, userId]);
  return getOwnedNotification(userId, notificationId);
}

export async function readAll(userId) {
  const result = await query('UPDATE notifications SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE user_id = ? AND is_read = 0', [userId]);
  return { updated: result.affectedRows, unreadCount: await getUnreadCount(userId) };
}

export async function deleteNotification(userId, notificationId) {
  await getOwnedNotification(userId, notificationId);
  await query('DELETE FROM notifications WHERE id = ? AND user_id = ?', [notificationId, userId]);
  return { id: Number(notificationId) };
}

export async function createTestNotification(admin, payload) {
  const target = await queryOne('SELECT id, full_name AS fullName FROM users WHERE id = ?', [payload.userId]);
  if (!target) throw notFound('Target user not found');
  const notificationId = await createNotification(target.id, {
    type: payload.type || 'test',
    title: payload.title || 'Test notification',
    body: payload.body || `This is a test notification sent by ${admin.full_name}.`,
    link: payload.link || null,
    priority: payload.priority || 'normal',
  });
  return queryOne(`${NOTIFICATION_SELECT} WHERE id = ?`, [notificationId]);
}
