import { query, queryOne } from '../../config/database.js';
import { badRequest, forbidden, notFound } from '../../utils/ApiError.js';
import { getPagination, buildPagination } from '../../utils/response.js';
import { sanitizeSearch } from '../../utils/constants.js';
import { isAdmin } from '../../middleware/authorize.js';

const VISIBILITY_SQL = `(p.visibility = 'all'
  OR (p.visibility = 'university' AND ? IS NOT NULL AND u.university_id = ?)
  OR (p.visibility = 'group' AND p.group_id IN (
    SELECT gm.group_id FROM group_members gm WHERE gm.user_id = ? AND gm.status = 'active'
  ))
  OR p.user_id = ?)`;

const POST_SELECT = `SELECT p.id, p.user_id AS userId, p.group_id AS groupId, p.title, p.body, p.visibility,
  p.is_pinned AS isPinned, p.created_at AS createdAt, p.updated_at AS updatedAt,
  u.full_name AS authorName, u.avatar_url AS authorAvatar,
  g.name AS groupName,
  (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS commentCount,
  (SELECT COUNT(*) FROM reactions r WHERE r.post_id = p.id) AS reactionCount,
  CASE WHEN ur.id IS NOT NULL THEN 1 ELSE 0 END AS reacted
  FROM posts p JOIN users u ON u.id = p.user_id
  LEFT JOIN study_groups g ON g.id = p.group_id
  LEFT JOIN reactions ur ON ur.post_id = p.id AND ur.user_id = ?`;

const PLAIN_POST_SELECT = `SELECT id, user_id AS userId, group_id AS groupId, title, body, visibility,
  is_pinned AS isPinned, created_at AS createdAt, updated_at AS updatedAt FROM posts WHERE id = ?`;

const COMMENT_SELECT = `SELECT c.id, c.post_id AS postId, c.user_id AS userId, c.parent_id AS parentId,
  c.body, c.created_at AS createdAt, c.updated_at AS updatedAt,
  u.full_name AS authorName, u.avatar_url AS authorAvatar
  FROM comments c JOIN users u ON u.id = c.user_id`;

const REPORT_SELECT = `SELECT cr.id, cr.reporter_id AS reporterId, cr.target_type AS targetType,
  cr.target_id AS targetId, cr.reason, cr.status, cr.reviewed_by AS reviewedBy,
  cr.reviewed_at AS reviewedAt, cr.created_at AS createdAt,
  u.full_name AS reporterName, r.full_name AS reviewerName
  FROM content_reports cr JOIN users u ON u.id = cr.reporter_id
  LEFT JOIN users r ON r.id = cr.reviewed_by`;

const visibilityParams = (user) => [user.university_id || null, user.university_id || null, user.id, user.id];

const decoratePost = (row) => ({
  ...row,
  commentCount: Number(row.commentCount),
  reactionCount: Number(row.reactionCount),
  reacted: Boolean(row.reacted),
  isPinned: Boolean(row.isPinned),
});

const getVisiblePost = async (user, postId) => {
  const post = await queryOne(
    `${POST_SELECT} WHERE ${VISIBILITY_SQL} AND p.id = ?`,
    [user.id, ...visibilityParams(user), postId],
  );
  if (!post) throw notFound('Post not found');
  return decoratePost(post);
};

const getPostRow = async (postId) => {
  const post = await queryOne('SELECT * FROM posts WHERE id = ?', [postId]);
  if (!post) throw notFound('Post not found');
  return post;
};

const getCommentRow = async (commentId) => {
  const comment = await queryOne('SELECT id, post_id AS postId, user_id AS userId, body FROM comments WHERE id = ?', [commentId]);
  if (!comment) throw notFound('Comment not found');
  return comment;
};

const requireAuthorOrAdmin = (user, ownerId) => {
  if (Number(ownerId) !== Number(user.id) && !isAdmin(user)) throw forbidden('You do not have permission to perform this action');
};

const reactionCount = async (postId) => {
  const row = await queryOne('SELECT COUNT(*) AS total FROM reactions WHERE post_id = ?', [postId]);
  return Number(row.total);
};

export async function listPosts(user, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = [VISIBILITY_SQL];
  const params = visibilityParams(user);
  if (filters.groupId) {
    where.push('p.group_id = ?');
    params.push(Number(filters.groupId));
  }
  if (filters.search) {
    const term = sanitizeSearch(filters.search);
    where.push('(p.title LIKE ? OR p.body LIKE ?)');
    params.push(term, term);
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM posts p JOIN users u ON u.id = p.user_id WHERE ${whereSql}`,
    params,
  );
  const order = filters.sort === 'popular'
    ? 'reactionCount DESC, p.created_at DESC, p.id DESC'
    : 'p.created_at DESC, p.id DESC';
  const rows = await query(
    `${POST_SELECT} WHERE ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`,
    [user.id, ...params, limit, offset],
  );
  return {
    items: rows.map(decoratePost),
    pagination: buildPagination(Number(countRow.total), page, limit),
  };
}

export async function getPost(user, postId) {
  const post = await getVisiblePost(user, postId);
  const [comments, reactions] = await Promise.all([
    query(
      `${COMMENT_SELECT} WHERE c.post_id = ? ORDER BY c.parent_id IS NOT NULL, c.created_at, c.id`,
      [postId],
    ),
    query(
      `SELECT r.id, r.post_id AS postId, r.user_id AS userId, r.reaction_type AS reactionType,
        r.created_at AS createdAt, u.full_name AS userName
       FROM reactions r JOIN users u ON u.id = r.user_id
       WHERE r.post_id = ? ORDER BY r.created_at`,
      [postId],
    ),
  ]);
  return { post, comments, reactions };
}

export async function createPost(user, payload) {
  let groupId = payload.groupId || null;
  let visibility = payload.visibility || 'university';
  if (groupId) {
    const group = await queryOne('SELECT id FROM study_groups WHERE id = ?', [groupId]);
    if (!group) throw notFound('Study group not found');
    const membership = await queryOne(
      "SELECT id FROM group_members WHERE group_id = ? AND user_id = ? AND status = 'active'",
      [groupId, user.id],
    );
    if (!membership) throw forbidden('You must be a group member to post in this group');
    visibility = 'group';
  } else if (visibility === 'group') {
    throw badRequest('A group is required for group posts');
  }
  const result = await query(
    'INSERT INTO posts (user_id, group_id, title, body, visibility) VALUES (?, ?, ?, ?, ?)',
    [user.id, groupId, payload.title || null, payload.body.trim(), visibility],
  );
  return getVisiblePost(user, result.insertId);
}

export async function updatePost(user, postId, payload) {
  const current = await getPostRow(postId);
  requireAuthorOrAdmin(user, current.user_id);
  const visibility = current.group_id ? 'group' : (payload.visibility ?? current.visibility);
  if (visibility === 'group' && !current.group_id) throw badRequest('A group is required for group posts');
  const fields = [];
  const params = [];
  if (payload.title !== undefined) {
    fields.push('title = ?');
    params.push(payload.title || null);
  }
  if (payload.body !== undefined) {
    fields.push('body = ?');
    params.push(payload.body.trim());
  }
  if (payload.visibility !== undefined || current.group_id) {
    fields.push('visibility = ?');
    params.push(visibility);
  }
  if (fields.length) {
    await query(`UPDATE posts SET ${fields.join(', ')} WHERE id = ?`, [...params, postId]);
  }
  return queryOne(PLAIN_POST_SELECT, [postId]);
}

export async function deletePost(user, postId) {
  const post = await getPostRow(postId);
  requireAuthorOrAdmin(user, post.user_id);
  await query('DELETE FROM posts WHERE id = ?', [postId]);
  return { id: Number(postId) };
}

export async function createComment(user, postId, payload) {
  await getVisiblePost(user, postId);
  if (payload.parentId) {
    const parent = await queryOne('SELECT id FROM comments WHERE id = ? AND post_id = ?', [payload.parentId, postId]);
    if (!parent) throw notFound('Parent comment not found');
  }
  const result = await query(
    'INSERT INTO comments (post_id, user_id, parent_id, body) VALUES (?, ?, ?, ?)',
    [postId, user.id, payload.parentId || null, payload.body.trim()],
  );
  return queryOne(`${COMMENT_SELECT} WHERE c.id = ?`, [result.insertId]);
}

export async function updateComment(user, commentId, payload) {
  const comment = await getCommentRow(commentId);
  requireAuthorOrAdmin(user, comment.userId);
  await query('UPDATE comments SET body = ? WHERE id = ?', [payload.body.trim(), commentId]);
  return queryOne(`${COMMENT_SELECT} WHERE c.id = ?`, [commentId]);
}

export async function deleteComment(user, commentId) {
  const comment = await getCommentRow(commentId);
  requireAuthorOrAdmin(user, comment.userId);
  await query('DELETE FROM comments WHERE id = ?', [commentId]);
  return { id: Number(commentId) };
}

export async function react(user, postId, reactionType) {
  await getVisiblePost(user, postId);
  await query(
    `INSERT INTO reactions (post_id, user_id, reaction_type) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE reaction_type = VALUES(reaction_type)`,
    [postId, user.id, reactionType],
  );
  return { postId: Number(postId), reactionType, reacted: true, reactionCount: await reactionCount(postId) };
}

export async function unreact(user, postId) {
  await getVisiblePost(user, postId);
  await query('DELETE FROM reactions WHERE post_id = ? AND user_id = ?', [postId, user.id]);
  return { postId: Number(postId), reactionType: null, reacted: false, reactionCount: await reactionCount(postId) };
}

export async function createReport(user, payload) {
  const table = payload.targetType === 'post' ? 'posts' : 'comments';
  const target = await queryOne(`SELECT id FROM ${table} WHERE id = ?`, [payload.targetId]);
  if (!target) throw notFound('Report target not found');
  const result = await query(
    'INSERT INTO content_reports (reporter_id, target_type, target_id, reason) VALUES (?, ?, ?, ?)',
    [user.id, payload.targetType, payload.targetId, payload.reason.trim()],
  );
  return queryOne(`${REPORT_SELECT} WHERE cr.id = ?`, [result.insertId]);
}

export async function listReports(filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = [];
  const params = [];
  if (filters.status) {
    where.push('status = ?');
    params.push(String(filters.status));
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM content_reports ${whereSql}`, params);
  const rows = await query(
    `${REPORT_SELECT} ${whereSql} ORDER BY cr.created_at DESC, cr.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return { items: rows, pagination: buildPagination(Number(countRow.total), page, limit) };
}

export async function updateReport(user, reportId, status) {
  const report = await queryOne(`${REPORT_SELECT} WHERE cr.id = ?`, [reportId]);
  if (!report) throw notFound('Report not found');
  await query(
    'UPDATE content_reports SET status = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?',
    [status, user.id, reportId],
  );
  return queryOne(`${REPORT_SELECT} WHERE cr.id = ?`, [reportId]);
}
