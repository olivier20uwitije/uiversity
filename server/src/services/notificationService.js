import { query } from '../config/database.js';

export async function createNotification(userId, { type, title, body = null, link = null, priority = 'normal' }) {
  if (!userId) return null;
  const result = await query(
    `INSERT INTO notifications (user_id, type, title, body, link, priority)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, type, title, body, link, priority],
  );
  return result.insertId;
}

export async function notifyUsers(userIds, notification) {
  const recipients = [...new Set(userIds.filter(Boolean))];
  return Promise.all(recipients.map((userId) => createNotification(userId, notification)));
}
