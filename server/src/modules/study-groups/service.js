import { query, queryOne, transaction } from '../../config/database.js';
import { badRequest, conflict, forbidden, notFound } from '../../utils/ApiError.js';
import { getPagination, buildPagination } from '../../utils/response.js';
import { sanitizeSearch } from '../../utils/constants.js';
import { isAdmin } from '../../middleware/authorize.js';
import { notifyUsers } from '../../services/notificationService.js';

const GROUP_DETAIL_SELECT = `SELECT sg.id, sg.name, sg.description, sg.course_id AS courseId, sg.owner_id AS ownerId,
  sg.visibility, sg.created_at AS createdAt, sg.updated_at AS updatedAt,
  u.full_name AS ownerName, u.avatar_url AS ownerAvatar,
  c.title AS courseTitle, c.code AS courseCode,
  (SELECT COUNT(*) FROM group_members m WHERE m.group_id = sg.id AND m.status = 'active') AS memberCount
  FROM study_groups sg
  LEFT JOIN users u ON u.id = sg.owner_id
  LEFT JOIN courses c ON c.id = sg.course_id`;

const GROUP_LIST_SELECT = `SELECT sg.id, sg.name, sg.description, sg.course_id AS courseId, sg.owner_id AS ownerId,
  sg.visibility, sg.created_at AS createdAt, sg.updated_at AS updatedAt,
  u.full_name AS ownerName, u.avatar_url AS ownerAvatar,
  c.title AS courseTitle, c.code AS courseCode,
  (SELECT COUNT(*) FROM group_members m WHERE m.group_id = sg.id AND m.status = 'active') AS memberCount,
  CASE WHEN gm.id IS NOT NULL THEN 1 ELSE 0 END AS isMember
  FROM study_groups sg
  LEFT JOIN users u ON u.id = sg.owner_id
  LEFT JOIN courses c ON c.id = sg.course_id
  LEFT JOIN group_members gm ON gm.group_id = sg.id AND gm.user_id = ? AND gm.status = 'active'`;

const GROUP_POST_SELECT = `SELECT p.id, p.user_id AS userId, p.group_id AS groupId, p.title, p.body,
  p.visibility, p.is_pinned AS isPinned, p.created_at AS createdAt, p.updated_at AS updatedAt,
  u.full_name AS authorName, u.avatar_url AS authorAvatar, g.name AS groupName,
  (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS commentCount,
  (SELECT COUNT(*) FROM reactions r WHERE r.post_id = p.id) AS reactionCount
  FROM posts p JOIN users u ON u.id = p.user_id
  LEFT JOIN study_groups g ON g.id = p.group_id`;

const getGroupRow = async (groupId) => {
  const group = await queryOne(`${GROUP_DETAIL_SELECT} WHERE sg.id = ?`, [groupId]);
  if (!group) throw notFound('Study group not found');
  return group;
};

const getMembership = (groupId, userId) => queryOne(
  'SELECT id, role, status FROM group_members WHERE group_id = ? AND user_id = ? AND status = ?',
  [groupId, userId, 'active'],
);

const requireGroup = async (user, groupId) => {
  const group = await getGroupRow(groupId);
  const membership = await getMembership(groupId, user.id);
  const admin = isAdmin(user);
  const owner = Number(group.ownerId) === Number(user.id);
  if (group.visibility !== 'public' && !admin && !owner && !membership) {
    throw forbidden('You do not have access to this study group');
  }
  return { group, membership, admin, owner };
};

const requireOwnerOrAdmin = async (user, groupId) => {
  const context = await requireGroup(user, groupId);
  if (!context.owner && !context.admin) throw forbidden('Only the group owner can perform this action');
  return context;
};

const requireMember = async (user, groupId) => {
  const context = await requireGroup(user, groupId);
  if (!context.membership && !context.admin) throw forbidden('Only group members can perform this action');
  return context;
};

const buildUpdate = async (groupId, values) => {
  const fields = [];
  const params = [];
  Object.entries(values).forEach(([column, value]) => {
    if (value !== undefined) {
      fields.push(`${column} = ?`);
      params.push(value);
    }
  });
  if (fields.length) {
    await query(`UPDATE study_groups SET ${fields.join(', ')} WHERE id = ?`, [...params, groupId]);
  }
};

const getInvitation = async (invitationId, userId) => {
  const invitation = await queryOne(
    `SELECT gi.id, gi.group_id AS groupId, gi.inviter_id AS inviterId, gi.invitee_id AS inviteeId,
      gi.status, gi.created_at AS createdAt, sg.name AS groupName, u.full_name AS inviterName
     FROM group_invitations gi JOIN study_groups sg ON sg.id = gi.group_id JOIN users u ON u.id = gi.inviter_id
     WHERE gi.id = ? AND gi.invitee_id = ?`,
    [invitationId, userId],
  );
  if (!invitation) throw notFound('Group invitation not found');
  return invitation;
};

export async function listGroups(user, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['1 = 1'];
  const params = [user.id];
  if (!isAdmin(user)) {
    where.push("(sg.visibility = 'public' OR sg.owner_id = ? OR gm.id IS NOT NULL)");
    params.push(user.id);
  }
  if (filters.courseId) {
    where.push('sg.course_id = ?');
    params.push(Number(filters.courseId));
  }
  if (filters.search) {
    const term = sanitizeSearch(filters.search);
    where.push('(sg.name LIKE ? OR sg.description LIKE ?)');
    params.push(term, term);
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM study_groups sg
     LEFT JOIN group_members gm ON gm.group_id = sg.id AND gm.user_id = ? AND gm.status = 'active'
     WHERE ${whereSql}`,
    params,
  );
  const rows = await query(
    `${GROUP_LIST_SELECT} WHERE ${whereSql} ORDER BY sg.updated_at DESC, sg.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return {
    items: rows.map((row) => ({ ...row, memberCount: Number(row.memberCount), isMember: Boolean(row.isMember) })),
    pagination: buildPagination(Number(countRow.total), page, limit),
  };
}

export async function getGroupDetails(user, groupId) {
  const { group, membership } = await requireGroup(user, groupId);
  const [members, posts] = await Promise.all([
    query(
      `SELECT u.id AS userId, u.full_name AS fullName, u.avatar_url AS avatarUrl, gm.role, gm.status, gm.joined_at AS joinedAt
       FROM group_members gm JOIN users u ON u.id = gm.user_id
       WHERE gm.group_id = ? ORDER BY FIELD(gm.role, 'owner', 'member'), gm.joined_at`,
      [groupId],
    ),
    query(`${GROUP_POST_SELECT} WHERE p.group_id = ? ORDER BY p.is_pinned DESC, p.created_at DESC`, [groupId]),
  ]);
  return {
    group: { ...group, isMember: Boolean(membership) },
    owner: { id: group.ownerId, fullName: group.ownerName, avatarUrl: group.ownerAvatar },
    members,
    posts,
  };
}

export async function createGroup(user, payload) {
  if (payload.courseId) {
    const course = await queryOne('SELECT id FROM courses WHERE id = ?', [payload.courseId]);
    if (!course) throw notFound('Course not found');
  }
  const groupId = await transaction(async (connection) => {
    const [result] = await connection.execute(
      'INSERT INTO study_groups (name, description, course_id, owner_id, visibility) VALUES (?, ?, ?, ?, ?)',
      [
        payload.name.trim(),
        payload.description || null,
        payload.courseId || null,
        user.id,
        payload.visibility || 'public',
      ],
    );
    await connection.execute(
      "INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, 'owner')",
      [result.insertId, user.id],
    );
    return result.insertId;
  });
  return getGroupRow(groupId);
}

export async function updateGroup(user, groupId, payload) {
  await requireOwnerOrAdmin(user, groupId);
  if (payload.courseId) {
    const course = await queryOne('SELECT id FROM courses WHERE id = ?', [payload.courseId]);
    if (!course) throw notFound('Course not found');
  }
  await buildUpdate(groupId, {
    name: payload.name,
    description: payload.description,
    course_id: payload.courseId,
    visibility: payload.visibility,
  });
  return getGroupRow(groupId);
}

export async function deleteGroup(user, groupId) {
  await requireOwnerOrAdmin(user, groupId);
  await query('DELETE FROM study_groups WHERE id = ?', [groupId]);
  return { id: Number(groupId) };
}

export async function joinGroup(user, groupId) {
  const { group } = await requireGroup(user, groupId);
  if (group.visibility !== 'public' && !isAdmin(user)) throw forbidden('This study group is private');
  const existing = await queryOne('SELECT id FROM group_members WHERE group_id = ? AND user_id = ?', [groupId, user.id]);
  if (existing) throw conflict('You are already a member of this group');
  await query("INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, 'member')", [groupId, user.id]);
  return { groupId: Number(groupId), userId: user.id, role: 'member' };
}

export async function inviteUser(user, groupId, inviteeId) {
  const { group } = await requireOwnerOrAdmin(user, groupId);
  if (Number(inviteeId) === Number(user.id)) throw badRequest('You cannot invite yourself');
  const invitee = await queryOne('SELECT id, full_name AS fullName FROM users WHERE id = ?', [inviteeId]);
  if (!invitee) throw notFound('Invitee not found');
  const existingMember = await queryOne('SELECT id FROM group_members WHERE group_id = ? AND user_id = ?', [groupId, inviteeId]);
  if (existingMember) throw conflict('This user is already a group member');
  const pending = await queryOne(
    "SELECT id FROM group_invitations WHERE group_id = ? AND invitee_id = ? AND status = 'pending'",
    [groupId, inviteeId],
  );
  if (pending) throw conflict('An invitation is already pending for this user');
  const result = await query(
    'INSERT INTO group_invitations (group_id, inviter_id, invitee_id) VALUES (?, ?, ?)',
    [groupId, user.id, inviteeId],
  );
  await notifyUsers([inviteeId], {
    type: 'group_invitation',
    title: 'Study group invitation',
    body: `${user.full_name} invited you to join "${group.name}".`,
    link: `/study-groups/${groupId}`,
  });
  return getInvitation(result.insertId, inviteeId);
}

export async function listInvitations(userId) {
  return query(
    `SELECT gi.id, gi.group_id AS groupId, gi.inviter_id AS inviterId, gi.status, gi.created_at AS createdAt,
      sg.name AS groupName, sg.visibility, u.full_name AS inviterName
     FROM group_invitations gi
     JOIN study_groups sg ON sg.id = gi.group_id
     JOIN users u ON u.id = gi.inviter_id
     WHERE gi.invitee_id = ? AND gi.status = 'pending'
     ORDER BY gi.created_at DESC`,
    [userId],
  );
}

export async function respondInvitation(userId, invitationId, accept) {
  return transaction(async (connection) => {
    const [rows] = await connection.execute(
      'SELECT id, group_id AS groupId, status FROM group_invitations WHERE id = ? AND invitee_id = ?',
      [invitationId, userId],
    );
    const invitation = rows[0];
    if (!invitation || invitation.status !== 'pending') throw notFound('Pending group invitation not found');
    if (accept) {
      await connection.execute(
        "INSERT IGNORE INTO group_members (group_id, user_id, role) VALUES (?, ?, 'member')",
        [invitation.groupId, userId],
      );
    }
    const status = accept ? 'accepted' : 'declined';
    await connection.execute('UPDATE group_invitations SET status = ? WHERE id = ?', [status, invitationId]);
    return { id: Number(invitationId), groupId: invitation.groupId, status, joined: accept };
  });
}

export async function listPosts(user, groupId) {
  await requireGroup(user, groupId);
  return query(`${GROUP_POST_SELECT} WHERE p.group_id = ? ORDER BY p.is_pinned DESC, p.created_at DESC`, [groupId]);
}

export async function createPost(user, groupId, payload) {
  await requireMember(user, groupId);
  const result = await query(
    "INSERT INTO posts (user_id, group_id, body, visibility) VALUES (?, ?, ?, 'group')",
    [user.id, groupId, payload.body.trim()],
  );
  return queryOne(`${GROUP_POST_SELECT} WHERE p.id = ?`, [result.insertId]);
}
