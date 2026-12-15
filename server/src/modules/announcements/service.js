import { query, queryOne } from '../../config/database.js';
import { badRequest, notFound } from '../../utils/ApiError.js';
import { buildPagination, getPagination } from '../../utils/response.js';
import { notifyUsers } from '../../services/notificationService.js';

const ANNOUNCEMENT_SELECT = `SELECT a.id, a.author_id AS authorId, a.university_id AS universityId,
  a.faculty_id AS facultyId, a.department_id AS departmentId, a.audience, a.title, a.body,
  a.published_at AS publishedAt, a.created_at AS createdAt,
  u.full_name AS authorName, u.avatar_url AS authorAvatar,
  uni.name AS universityName, f.name AS facultyName, d.name AS departmentName,
  CASE WHEN ar.id IS NOT NULL THEN 1 ELSE 0 END AS isRead, ar.read_at AS readAt
  FROM announcements a JOIN users u ON u.id = a.author_id
  LEFT JOIN universities uni ON uni.id = a.university_id
  LEFT JOIN faculties f ON f.id = a.faculty_id
  LEFT JOIN departments d ON d.id = a.department_id
  LEFT JOIN announcement_reads ar ON ar.announcement_id = a.id AND ar.user_id = ?`;

const VISIBLE_SQL = `(a.published_at IS NULL OR a.published_at <= NOW())
  AND (a.audience = 'all'
    OR (a.audience = 'university' AND a.university_id = ?)
    OR (a.audience = 'faculty' AND a.faculty_id = ?)
    OR (a.audience = 'department' AND a.department_id = ?))`;

const TARGETS = {
  university: { table: 'universities', column: 'university_id', field: 'universityId', label: 'university' },
  faculty: { table: 'faculties', column: 'faculty_id', field: 'facultyId', label: 'faculty' },
  department: { table: 'departments', column: 'department_id', field: 'departmentId', label: 'department' },
};

const visibilityParams = (user) => [user.university_id || null, user.faculty_id || null, user.department_id || null];

const decorate = (row) => ({ ...row, isRead: Boolean(row.isRead) });

const getAnnouncementRow = async (announcementId) => {
  const announcement = await queryOne(
    `SELECT a.*, u.full_name AS authorName FROM announcements a JOIN users u ON u.id = a.author_id WHERE a.id = ?`,
    [announcementId],
  );
  if (!announcement) throw notFound('Announcement not found');
  return announcement;
};

const validateTarget = async (audience, targetId) => {
  const target = TARGETS[audience];
  if (!target || !targetId) return;
  const row = await queryOne(`SELECT id FROM ${target.table} WHERE id = ?`, [targetId]);
  if (!row) throw badRequest(`The selected ${target.label} does not exist`);
};

const notifyRecipients = async (user, announcement, audience, targetId) => {
  const base = 'SELECT id FROM users WHERE is_active = 1';
  const sqlByAudience = {
    all: `${base} AND id <> ? ORDER BY id LIMIT 500`,
    university: `${base} AND university_id = ? AND id <> ? ORDER BY id LIMIT 500`,
    faculty: `${base} AND faculty_id = ? AND id <> ? ORDER BY id LIMIT 500`,
    department: `${base} AND department_id = ? AND id <> ? ORDER BY id LIMIT 500`,
  };
  const params = audience === 'all' ? [user.id] : [targetId, user.id];
  const recipients = await query(sqlByAudience[audience], params);
  const notification = {
    type: 'announcement',
    title: announcement.title,
    body: announcement.body.length > 500 ? `${announcement.body.slice(0, 497)}...` : announcement.body,
    link: `/announcements/${announcement.id}`,
    priority: 'normal',
  };
  for (let index = 0; index < recipients.length; index += 50) {
    await notifyUsers(recipients.slice(index, index + 50).map((row) => row.id), notification);
  }
};

export async function listAnnouncements(user, filters) {
  const { page, limit, offset } = getPagination(filters);
  const params = visibilityParams(user);
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM announcements a WHERE ${VISIBLE_SQL}`, params);
  const rows = await query(
    `${ANNOUNCEMENT_SELECT} WHERE ${VISIBLE_SQL}
     ORDER BY (a.published_at IS NULL OR a.published_at <= NOW()) DESC,
       COALESCE(a.published_at, a.created_at) DESC, a.id DESC LIMIT ? OFFSET ?`,
    [user.id, ...params, limit, offset],
  );
  return {
    items: rows.map(decorate),
    pagination: buildPagination(Number(countRow.total), page, limit),
  };
}

export async function getAnnouncement(user, announcementId) {
  const announcement = await queryOne(
    `${ANNOUNCEMENT_SELECT} WHERE ${VISIBLE_SQL} AND a.id = ?`,
    [user.id, ...visibilityParams(user), announcementId],
  );
  if (!announcement) throw notFound('Announcement not found');
  return decorate(announcement);
}

export async function createAnnouncement(user, payload) {
  const audience = payload.audience;
  const target = TARGETS[audience];
  const targetId = target ? payload[target.field] : null;
  await validateTarget(audience, targetId);
  const universityId = audience === 'university' ? targetId : null;
  const facultyId = audience === 'faculty' ? targetId : null;
  const departmentId = audience === 'department' ? targetId : null;
  const result = await query(
    `INSERT INTO announcements
      (author_id, university_id, faculty_id, department_id, audience, title, body, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [user.id, universityId, facultyId, departmentId, audience, payload.title.trim(), payload.body.trim(), payload.publishedAt || null],
  );
  const announcement = await getAnnouncementRow(result.insertId);
  await notifyRecipients(user, announcement, audience, targetId);
  return announcement;
}

export async function updateAnnouncement(user, announcementId, payload) {
  const current = await getAnnouncementRow(announcementId);
  const audience = payload.audience || current.audience;
  const target = TARGETS[audience];
  let targetId = null;
  if (target) {
    const field = payload[target.field] !== undefined ? payload[target.field] : current[target.field];
    if (payload[target.field] !== undefined) await validateTarget(audience, field);
    if (!field) throw badRequest(`A ${target.label} is required for this audience`);
    targetId = field;
  }
  await query(
    `UPDATE announcements SET university_id = ?, faculty_id = ?, department_id = ?, audience = ?,
      title = ?, body = ?, published_at = ? WHERE id = ?`,
    [
      audience === 'university' ? targetId : null,
      audience === 'faculty' ? targetId : null,
      audience === 'department' ? targetId : null,
      audience,
      payload.title === undefined ? current.title : payload.title.trim(),
      payload.body === undefined ? current.body : payload.body.trim(),
      payload.publishedAt === undefined ? current.published_at : payload.publishedAt,
      announcementId,
    ],
  );
  return getAnnouncementRow(announcementId);
}

export async function deleteAnnouncement(user, announcementId) {
  await getAnnouncementRow(announcementId);
  await query('DELETE FROM announcements WHERE id = ?', [announcementId]);
  return { id: Number(announcementId) };
}

export async function markRead(user, announcementId) {
  await getAnnouncement(user, announcementId);
  await query('INSERT IGNORE INTO announcement_reads (announcement_id, user_id) VALUES (?, ?)', [announcementId, user.id]);
  const row = await queryOne(
    'SELECT read_at AS readAt FROM announcement_reads WHERE announcement_id = ? AND user_id = ?',
    [announcementId, user.id],
  );
  return { announcementId: Number(announcementId), read: true, readAt: row.readAt };
}
