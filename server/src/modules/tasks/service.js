import { query, queryOne } from '../../config/database.js';
import { notFound } from '../../utils/ApiError.js';
import { getPagination, buildPagination } from '../../utils/response.js';
import { sanitizeSearch } from '../../utils/constants.js';

const TASK_SELECT = `SELECT t.id, t.course_id AS courseId, c.title AS courseTitle, t.title, t.description,
  t.category, t.priority, t.status, t.due_at AS dueAt, t.reminder_at AS reminderAt,
  t.completed_at AS completedAt, t.created_at AS createdAt, t.updated_at AS updatedAt
  FROM tasks t LEFT JOIN courses c ON c.id = t.course_id`;

const getOwnedTask = async (userId, taskId) => {
  const task = await queryOne(`${TASK_SELECT} WHERE t.id = ? AND t.user_id = ?`, [taskId, userId]);
  if (!task) throw notFound('Task not found');
  return task;
};

const toDateParam = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? `${value} 23:59:59` : value);

export async function listTasks(userId, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['t.user_id = ?'];
  const params = [userId];
  if (filters.status) {
    where.push('t.status = ?');
    params.push(String(filters.status));
  }
  if (filters.category) {
    where.push('t.category = ?');
    params.push(String(filters.category));
  }
  if (filters.priority) {
    where.push('t.priority = ?');
    params.push(String(filters.priority));
  }
  if (filters.courseId) {
    where.push('t.course_id = ?');
    params.push(Number(filters.courseId));
  }
  if (filters.search) {
    const term = sanitizeSearch(filters.search);
    where.push('(t.title LIKE ? OR t.description LIKE ?)');
    params.push(term, term);
  }
  if (filters.from) {
    where.push('t.due_at >= ?');
    params.push(String(filters.from));
  }
  if (filters.to) {
    where.push('t.due_at <= ?');
    params.push(toDateParam(filters.to));
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM tasks t WHERE ${whereSql}`, params);
  const rows = await query(
    `${TASK_SELECT} WHERE ${whereSql}
     ORDER BY CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END, t.due_at IS NULL, t.due_at, t.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return { items: rows, pagination: buildPagination(Number(countRow.total), page, limit) };
}

export async function getTask(userId, taskId) {
  return getOwnedTask(userId, taskId);
}

export async function createTask(userId, payload) {
  const status = payload.status || 'pending';
  const result = await query(
    `INSERT INTO tasks (user_id, course_id, title, description, category, priority, status, due_at, reminder_at, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      payload.courseId || null,
      payload.title.trim(),
      payload.description || null,
      payload.category || 'personal',
      payload.priority || 'medium',
      status,
      payload.dueAt ? new Date(payload.dueAt) : null,
      payload.reminderAt ? new Date(payload.reminderAt) : null,
      status === 'completed' ? new Date() : null,
    ],
  );
  return getOwnedTask(userId, result.insertId);
}

export async function updateTask(userId, taskId, payload) {
  const current = await getOwnedTask(userId, taskId);
  const status = payload.status ?? current.status;
  let completedAt = current.completedAt;
  if (status === 'completed' && current.status !== 'completed') completedAt = new Date();
  if (status !== 'completed') completedAt = null;
  await query(
    `UPDATE tasks SET course_id = ?, title = ?, description = ?, category = ?, priority = ?, status = ?,
      due_at = ?, reminder_at = ?, completed_at = ?
     WHERE id = ? AND user_id = ?`,
    [
      payload.courseId !== undefined ? payload.courseId : current.courseId,
      payload.title ?? current.title,
      payload.description !== undefined ? payload.description : current.description,
      payload.category ?? current.category,
      payload.priority ?? current.priority,
      status,
      payload.dueAt !== undefined ? (payload.dueAt ? new Date(payload.dueAt) : null) : current.dueAt,
      payload.reminderAt !== undefined ? (payload.reminderAt ? new Date(payload.reminderAt) : null) : current.reminderAt,
      completedAt,
      taskId,
      userId,
    ],
  );
  return getOwnedTask(userId, taskId);
}

export async function deleteTask(userId, taskId) {
  await getOwnedTask(userId, taskId);
  await query('DELETE FROM tasks WHERE id = ? AND user_id = ?', [taskId, userId]);
  return { id: taskId };
}

export async function toggleComplete(userId, taskId) {
  const current = await getOwnedTask(userId, taskId);
  const completed = current.status === 'completed';
  await query(
    'UPDATE tasks SET status = ?, completed_at = ? WHERE id = ? AND user_id = ?',
    [completed ? 'pending' : 'completed', completed ? null : new Date(), taskId, userId],
  );
  return getOwnedTask(userId, taskId);
}
