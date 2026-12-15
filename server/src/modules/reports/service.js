import { query, queryOne, transaction } from '../../config/database.js';
import { forbidden, notFound } from '../../utils/ApiError.js';
import { buildPagination, getPagination } from '../../utils/response.js';
import { isAdmin } from '../../middleware/authorize.js';
import { notifyUsers } from '../../services/notificationService.js';

const REPORT_SELECT = `SELECT ir.id, ir.user_id AS userId, ir.university_id AS universityId,
  ir.category, ir.title, ir.description, ir.priority, ir.status,
  ir.attachment_path AS attachmentPath, ir.is_anonymous AS isAnonymous,
  ir.created_at AS createdAt, ir.updated_at AS updatedAt,
  u.full_name AS reporterName, u.email AS reporterEmail, u.avatar_url AS reporterAvatar,
  uni.name AS universityName
  FROM issue_reports ir JOIN users u ON u.id = ir.user_id
  LEFT JOIN universities uni ON uni.id = ir.university_id`;

const decorateReport = (row, viewer) => {
  const anonymous = Boolean(row.isAnonymous) && !isAdmin(viewer);
  return {
    ...row,
    isAnonymous: Boolean(row.isAnonymous),
    reporterName: anonymous ? null : row.reporterName,
    reporterEmail: anonymous ? null : row.reporterEmail,
    reporterAvatar: anonymous ? null : row.reporterAvatar,
  };
};

const getUpdates = async (reportIds) => {
  if (!reportIds.length) return new Map();
  const placeholders = reportIds.map(() => '?').join(', ');
  const rows = await query(
    `SELECT iu.id, iu.report_id AS reportId, iu.author_id AS authorId, iu.status, iu.message,
      iu.created_at AS createdAt, u.full_name AS authorName, u.role AS authorRole
     FROM issue_report_updates iu LEFT JOIN users u ON u.id = iu.author_id
     WHERE iu.report_id IN (${placeholders}) ORDER BY iu.created_at, iu.id`,
    reportIds,
  );
  const updates = new Map(reportIds.map((id) => [String(id), []]));
  rows.forEach((row) => updates.get(String(row.reportId))?.push(row));
  return updates;
};

const attachUpdates = async (reports, viewer) => {
  const updates = await getUpdates(reports.map((report) => report.id));
  return reports.map((report) => decorateReport({ ...report, updates: updates.get(String(report.id)) || [] }, viewer));
};

const getReportRow = async (reportId) => {
  const report = await queryOne(`${REPORT_SELECT} WHERE ir.id = ?`, [reportId]);
  if (!report) throw notFound('Issue report not found');
  return report;
};

const requireAdminViewer = (viewer) => {
  if (!isAdmin(viewer)) throw forbidden('Only administrators can perform this action');
};

export async function listMyReports(user, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['ir.user_id = ?'];
  const params = [user.id];
  if (filters.status) {
    where.push('ir.status = ?');
    params.push(String(filters.status));
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM issue_reports ir WHERE ${whereSql}`, params);
  const rows = await query(
    `${REPORT_SELECT} WHERE ${whereSql} ORDER BY ir.created_at DESC, ir.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  const items = await attachUpdates(rows, user);
  return { items, pagination: buildPagination(Number(countRow.total), page, limit) };
}

export async function getMyReport(user, reportId) {
  const report = await queryOne(`${REPORT_SELECT} WHERE ir.id = ? AND ir.user_id = ?`, [reportId, user.id]);
  if (!report) throw notFound('Issue report not found');
  const [decorated] = await attachUpdates([report], user);
  return decorated;
}

export async function createReport(user, payload, filePath = null) {
  const result = await query(
    `INSERT INTO issue_reports
      (user_id, university_id, category, title, description, priority, status, attachment_path, is_anonymous)
     VALUES (?, ?, ?, ?, ?, ?, 'submitted', ?, ?)`,
    [
      user.id,
      user.university_id || null,
      payload.category.trim(),
      payload.title.trim(),
      payload.description.trim(),
      payload.priority || 'medium',
      filePath,
      payload.isAnonymous ? 1 : 0,
    ],
  );
  return getMyReport(user, result.insertId);
}

export async function listAdminReports(viewer, filters) {
  requireAdminViewer(viewer);
  const { page, limit, offset } = getPagination(filters);
  const where = ['1 = 1'];
  const params = [];
  if (filters.status) {
    where.push('ir.status = ?');
    params.push(String(filters.status));
  }
  if (filters.category) {
    where.push('ir.category = ?');
    params.push(String(filters.category));
  }
  const whereSql = where.join(' AND ');
  const [countRow, statRow, byCategory, rows] = await Promise.all([
    queryOne(`SELECT COUNT(*) AS total FROM issue_reports ir WHERE ${whereSql}`, params),
    queryOne(
      `SELECT COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END), 0) AS submitted,
        COALESCE(SUM(CASE WHEN status = 'under_review' THEN 1 ELSE 0 END), 0) AS underReview,
        COALESCE(SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END), 0) AS inProgress,
        COALESCE(SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END), 0) AS resolved,
        COALESCE(SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END), 0) AS closed
       FROM issue_reports`,
    ),
    query('SELECT category, COUNT(*) AS count FROM issue_reports GROUP BY category ORDER BY count DESC, category'),
    query(
      `${REPORT_SELECT} WHERE ${whereSql} ORDER BY ir.created_at DESC, ir.id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    ),
  ]);
  const items = await attachUpdates(rows, viewer);
  return {
    items,
    pagination: buildPagination(Number(countRow.total), page, limit),
    stats: {
      total: Number(statRow.total),
      pending: Number(statRow.submitted) + Number(statRow.underReview),
      submitted: Number(statRow.submitted),
      underReview: Number(statRow.underReview),
      inProgress: Number(statRow.inProgress),
      resolved: Number(statRow.resolved),
      closed: Number(statRow.closed),
      byCategory: byCategory.map((row) => ({ ...row, count: Number(row.count) })),
    },
  };
}

export async function getAdminReport(viewer, reportId) {
  requireAdminViewer(viewer);
  const [decorated] = await attachUpdates([await getReportRow(reportId)], viewer);
  return decorated;
}

export async function updateAdminReport(viewer, reportId, payload) {
  requireAdminViewer(viewer);
  const report = await transaction(async (connection) => {
    const [rows] = await connection.execute('SELECT id, user_id AS userId, title FROM issue_reports WHERE id = ? FOR UPDATE', [reportId]);
    if (!rows.length) throw notFound('Issue report not found');
    await connection.execute(
      'INSERT INTO issue_report_updates (report_id, author_id, status, message) VALUES (?, ?, ?, ?)',
      [reportId, viewer.id, payload.status, payload.message.trim()],
    );
    await connection.execute('UPDATE issue_reports SET status = ? WHERE id = ?', [payload.status, reportId]);
    return rows[0];
  });
  await notifyUsers([report.userId], {
    type: 'issue_report_update',
    title: 'Your issue report was updated',
    body: `${payload.message.trim()}${report.title ? ` (${report.title})` : ''}`,
    link: '/reports/my',
    priority: 'normal',
  });
  return getAdminReport(viewer, reportId);
}

export async function analytics(viewer) {
  requireAdminViewer(viewer);
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const [categoryCounts, trendRows, resolutionRow, statusRows] = await Promise.all([
    query('SELECT category, COUNT(*) AS count FROM issue_reports GROUP BY category ORDER BY count DESC, category'),
    query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count FROM issue_reports
       WHERE created_at >= ? GROUP BY DATE_FORMAT(created_at, '%Y-%m') ORDER BY month`,
      [start],
    ),
    queryOne(
      `SELECT COUNT(*) AS resolvedCount,
        AVG(TIMESTAMPDIFF(HOUR, created_at, updated_at)) AS averageHours,
        MIN(TIMESTAMPDIFF(HOUR, created_at, updated_at)) AS fastestHours,
        MAX(TIMESTAMPDIFF(HOUR, created_at, updated_at)) AS slowestHours
       FROM issue_reports WHERE status IN ('resolved', 'closed')`,
    ),
    query('SELECT status, COUNT(*) AS count FROM issue_reports GROUP BY status'),
  ]);
  const trendMap = new Map(trendRows.map((row) => [row.month, Number(row.count)]));
  const monthlyTrend = [];
  for (let index = 5; index >= 0; index -= 1) {
    const date = new Date(start.getFullYear(), start.getMonth() + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    monthlyTrend.push({
      month: key,
      label: date.toLocaleDateString('en-US', { month: 'short' }),
      count: Number(trendMap.get(key) || 0),
    });
  }
  const averageHours = Number(resolutionRow.averageHours || 0);
  return {
    categoryCounts: categoryCounts.map((row) => ({ ...row, count: Number(row.count) })),
    monthlyTrend,
    resolution: {
      resolvedCount: Number(resolutionRow.resolvedCount),
      averageHours: Number(averageHours.toFixed(1)),
      averageDays: Number((averageHours / 24).toFixed(1)),
      fastestHours: Number(resolutionRow.fastestHours || 0),
      slowestHours: Number(resolutionRow.slowestHours || 0),
    },
    statusCounts: statusRows.map((row) => ({ ...row, count: Number(row.count) })),
  };
}
