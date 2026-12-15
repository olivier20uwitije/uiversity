import { query, queryOne, transaction } from '../../config/database.js';
import { badRequest, conflict, forbidden, notFound } from '../../utils/ApiError.js';
import { getPagination, buildPagination } from '../../utils/response.js';
import { sanitizeSearch } from '../../utils/constants.js';
import { isAdmin } from '../../middleware/authorize.js';
import { notifyUsers } from '../../services/notificationService.js';

const PROJECT_SELECT = `SELECT p.id, p.owner_id AS ownerId, p.title, p.description, p.category, p.status, p.visibility,
  p.start_date AS startDate, p.end_date AS endDate, p.repository_url AS repositoryUrl, p.live_url AS liveUrl,
  p.progress, p.created_at AS createdAt, p.updated_at AS updatedAt,
  u.full_name AS ownerName, u.avatar_url AS ownerAvatar
  FROM projects p LEFT JOIN users u ON u.id = p.owner_id`;

const PROJECT_LIST_SELECT = `SELECT p.id, p.owner_id AS ownerId, p.title, p.description, p.category, p.status, p.visibility,
  p.start_date AS startDate, p.end_date AS endDate, p.repository_url AS repositoryUrl, p.live_url AS liveUrl,
  p.progress, p.created_at AS createdAt, p.updated_at AS updatedAt,
  u.full_name AS ownerName, u.avatar_url AS ownerAvatar,
  (SELECT COUNT(*) FROM project_members m WHERE m.project_id = p.id AND m.status = 'active') AS memberCount,
  CASE WHEN pm.id IS NOT NULL THEN 1 ELSE 0 END AS isMember
  FROM projects p
  LEFT JOIN users u ON u.id = p.owner_id
  LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ? AND pm.status = 'active'`;

const TASK_SELECT = `SELECT pt.id, pt.project_id AS projectId, pt.assignee_id AS assigneeId, pt.title, pt.description,
  pt.status, pt.priority, pt.due_at AS dueAt, pt.created_at AS createdAt, pt.updated_at AS updatedAt,
  u.full_name AS assigneeName, u.avatar_url AS assigneeAvatar
  FROM project_tasks pt LEFT JOIN users u ON u.id = pt.assignee_id`;

const MILESTONE_SELECT = `SELECT id, project_id AS projectId, title, description, status,
  due_at AS dueAt, completed_at AS completedAt, created_at AS createdAt
  FROM project_milestones`;

const DOCUMENT_SELECT = `SELECT pd.id, pd.project_id AS projectId, pd.uploader_id AS uploaderId, pd.title,
  pd.file_path AS filePath, pd.url, pd.created_at AS createdAt,
  u.full_name AS uploaderName
  FROM project_documents pd LEFT JOIN users u ON u.id = pd.uploader_id`;

const getProjectRow = async (projectId) => {
  const project = await queryOne(`${PROJECT_SELECT} WHERE p.id = ?`, [projectId]);
  if (!project) throw notFound('Project not found');
  return project;
};

const getMembership = (projectId, userId) => queryOne(
  'SELECT id, role, status FROM project_members WHERE project_id = ? AND user_id = ? AND status = ?',
  [projectId, userId, 'active'],
);

const requireProject = async (user, projectId) => {
  const project = await getProjectRow(projectId);
  const membership = await getMembership(projectId, user.id);
  const admin = isAdmin(user);
  const owner = Number(project.ownerId) === Number(user.id);
  if (project.visibility !== 'public' && !admin && !owner && !membership) {
    throw forbidden('You do not have access to this project');
  }
  return { project, membership, admin, owner };
};

const requireOwnerOrAdmin = async (user, projectId) => {
  const context = await requireProject(user, projectId);
  if (!context.owner && !context.admin) throw forbidden('Only the project owner can perform this action');
  return context;
};

const requireMember = async (user, projectId) => {
  const context = await requireProject(user, projectId);
  if (!context.membership && !context.admin) throw forbidden('Only project members can perform this action');
  return context;
};

const buildUpdate = async (table, id, values) => {
  const fields = [];
  const params = [];
  Object.entries(values).forEach(([column, value]) => {
    if (value !== undefined) {
      fields.push(`${column} = ?`);
      params.push(value);
    }
  });
  if (fields.length) {
    await query(`UPDATE ${table} SET ${fields.join(', ')} WHERE id = ?`, [...params, id]);
  }
};

const getTaskRow = async (taskId, projectId) => {
  const task = await queryOne(`${TASK_SELECT} WHERE pt.id = ? AND pt.project_id = ?`, [taskId, projectId]);
  if (!task) throw notFound('Project task not found');
  return task;
};

const getMilestoneRow = async (milestoneId, projectId) => {
  const milestone = await queryOne(`${MILESTONE_SELECT} WHERE id = ? AND project_id = ?`, [milestoneId, projectId]);
  if (!milestone) throw notFound('Project milestone not found');
  return milestone;
};

const requireAssignee = async (projectId, assigneeId) => {
  if (!assigneeId) return null;
  const member = await getMembership(projectId, assigneeId);
  if (!member) throw badRequest('Assignee must be a project member');
  return assigneeId;
};

const notifyProjectMembers = async (projectId, notification) => {
  const members = await query('SELECT user_id AS userId FROM project_members WHERE project_id = ? AND status = ?', [projectId, 'active']);
  await notifyUsers(members.map((member) => member.userId), notification);
};

const toBool = (value) => Boolean(value);

export async function listProjects(user, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['1 = 1'];
  const params = [user.id];
  if (!isAdmin(user)) {
    where.push("(p.visibility = 'public' OR p.owner_id = ? OR pm.id IS NOT NULL)");
    params.push(user.id);
  }
  if (filters.status) {
    where.push('p.status = ?');
    params.push(String(filters.status));
  }
  if (filters.category) {
    where.push('p.category = ?');
    params.push(String(filters.category));
  }
  if (filters.search) {
    const term = sanitizeSearch(filters.search);
    where.push('(p.title LIKE ? OR p.description LIKE ? OR p.category LIKE ?)');
    params.push(term, term, term);
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM projects p
     LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ? AND pm.status = 'active'
     WHERE ${whereSql}`,
    params,
  );
  const rows = await query(
    `${PROJECT_LIST_SELECT}
     WHERE ${whereSql}
     ORDER BY p.updated_at DESC, p.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return {
    items: rows.map((row) => ({
      ...row,
      memberCount: Number(row.memberCount),
      isMember: toBool(row.isMember),
      progress: Number(row.progress),
    })),
    pagination: buildPagination(Number(countRow.total), page, limit),
  };
}

export async function getProjectDetails(user, projectId) {
  const { project, membership } = await requireProject(user, projectId);
  const [members, tasks, milestones, documents] = await Promise.all([
    query(
      `SELECT u.id AS userId, u.full_name AS fullName, u.avatar_url AS avatarUrl, pm.role, pm.status, pm.joined_at AS joinedAt
       FROM project_members pm JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = ? ORDER BY FIELD(pm.role, 'owner', 'member'), pm.joined_at`,
      [projectId],
    ),
    query(`${TASK_SELECT} WHERE pt.project_id = ? ORDER BY pt.status, pt.due_at IS NULL, pt.due_at, pt.id`, [projectId]),
    query(`${MILESTONE_SELECT} WHERE project_id = ? ORDER BY due_at IS NULL, due_at, id`, [projectId]),
    query(`${DOCUMENT_SELECT} WHERE pd.project_id = ? ORDER BY pd.created_at DESC`, [projectId]),
  ]);
  return {
    project: { ...project, memberCount: members.length, isMember: toBool(membership) },
    owner: { id: project.ownerId, fullName: project.ownerName, avatarUrl: project.ownerAvatar },
    members,
    tasks,
    milestones,
    documents,
  };
}

export async function createProject(user, payload) {
  const projectId = await transaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO projects (owner_id, title, description, category, status, visibility, start_date, end_date, repository_url, live_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.id,
        payload.title.trim(),
        payload.description || null,
        payload.category || null,
        payload.status || 'idea',
        payload.visibility || 'public',
        payload.startDate || null,
        payload.endDate || null,
        payload.repositoryUrl || null,
        payload.liveUrl || null,
      ],
    );
    await connection.execute(
      "INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, 'owner')",
      [result.insertId, user.id],
    );
    return result.insertId;
  });
  return getProjectRow(projectId);
}

export async function updateProject(user, projectId, payload) {
  await requireOwnerOrAdmin(user, projectId);
  await buildUpdate('projects', projectId, {
    title: payload.title,
    description: payload.description,
    category: payload.category,
    status: payload.status,
    visibility: payload.visibility,
    start_date: payload.startDate,
    end_date: payload.endDate,
    repository_url: payload.repositoryUrl,
    live_url: payload.liveUrl,
  });
  return getProjectRow(projectId);
}

export async function deleteProject(user, projectId) {
  await requireOwnerOrAdmin(user, projectId);
  await query('DELETE FROM projects WHERE id = ?', [projectId]);
  return { id: Number(projectId) };
}

export async function joinProject(user, projectId) {
  const { project } = await requireProject(user, projectId);
  if (project.visibility !== 'public' && !isAdmin(user)) throw forbidden('This project is private');
  const existing = await queryOne('SELECT id FROM project_members WHERE project_id = ? AND user_id = ?', [projectId, user.id]);
  if (existing) throw conflict('You are already a member of this project');
  await query("INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, 'member')", [projectId, user.id]);
  return { projectId: Number(projectId), userId: user.id, role: 'member' };
}

export async function inviteUser(user, projectId, inviteeId) {
  const { project } = await requireOwnerOrAdmin(user, projectId);
  if (Number(inviteeId) === Number(user.id)) throw badRequest('You cannot invite yourself');
  const invitee = await queryOne('SELECT id, full_name AS fullName FROM users WHERE id = ?', [inviteeId]);
  if (!invitee) throw notFound('Invitee not found');
  const existingMember = await queryOne('SELECT id FROM project_members WHERE project_id = ? AND user_id = ?', [projectId, inviteeId]);
  if (existingMember) throw conflict('This user is already a project member');
  const pending = await queryOne(
    "SELECT id FROM project_invitations WHERE project_id = ? AND invitee_id = ? AND status = 'pending'",
    [projectId, inviteeId],
  );
  if (pending) throw conflict('An invitation is already pending for this user');
  const result = await query(
    'INSERT INTO project_invitations (project_id, inviter_id, invitee_id) VALUES (?, ?, ?)',
    [projectId, user.id, inviteeId],
  );
  await notifyUsers([inviteeId], {
    type: 'project_invitation',
    title: 'Project invitation',
    body: `${user.full_name} invited you to join "${project.title}".`,
    link: `/projects/${projectId}`,
  });
  return queryOne(
    `SELECT pi.id, pi.project_id AS projectId, pi.invitee_id AS inviteeId, pi.status, pi.created_at AS createdAt,
      p.title AS projectTitle, u.full_name AS inviteeName
     FROM project_invitations pi JOIN projects p ON p.id = pi.project_id JOIN users u ON u.id = pi.invitee_id
     WHERE pi.id = ?`,
    [result.insertId],
  );
}

export async function listInvitations(userId) {
  return query(
    `SELECT pi.id, pi.project_id AS projectId, pi.inviter_id AS inviterId, pi.status, pi.created_at AS createdAt,
      p.title AS projectTitle, p.visibility, u.full_name AS inviterName
     FROM project_invitations pi
     JOIN projects p ON p.id = pi.project_id
     JOIN users u ON u.id = pi.inviter_id
     WHERE pi.invitee_id = ? AND pi.status = 'pending'
     ORDER BY pi.created_at DESC`,
    [userId],
  );
}

export async function respondInvitation(userId, invitationId, accept) {
  return transaction(async (connection) => {
    const [rows] = await connection.execute(
      'SELECT id, project_id AS projectId, status FROM project_invitations WHERE id = ? AND invitee_id = ?',
      [invitationId, userId],
    );
    const invitation = rows[0];
    if (!invitation || invitation.status !== 'pending') throw notFound('Pending project invitation not found');
    if (accept) {
      await connection.execute(
        "INSERT IGNORE INTO project_members (project_id, user_id, role) VALUES (?, ?, 'member')",
        [invitation.projectId, userId],
      );
    }
    const status = accept ? 'accepted' : 'declined';
    await connection.execute('UPDATE project_invitations SET status = ? WHERE id = ?', [status, invitationId]);
    return { id: Number(invitationId), projectId: invitation.projectId, status, joined: accept };
  });
}

export async function listTasks(user, projectId) {
  await requireMember(user, projectId);
  return query(`${TASK_SELECT} WHERE pt.project_id = ? ORDER BY pt.status, pt.due_at IS NULL, pt.due_at, pt.id`, [projectId]);
}

export async function createTask(user, projectId, payload) {
  await requireMember(user, projectId);
  await requireAssignee(projectId, payload.assigneeId);
  const taskId = await transaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO project_tasks (project_id, assignee_id, title, description, status, priority, due_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        payload.assigneeId || null,
        payload.title.trim(),
        payload.description || null,
        payload.status || 'todo',
        payload.priority || 'medium',
        payload.dueAt || null,
      ],
    );
    return result.insertId;
  });
  const task = await getTaskRow(taskId, projectId);
  const { project } = await requireProject(user, projectId);
  await notifyProjectMembers(projectId, {
    type: 'project_task',
    title: 'New project task',
    body: `${user.full_name} added "${task.title}" to "${project.title}".`,
    link: `/projects/${projectId}`,
  });
  return task;
}

export async function updateTask(user, taskId, payload) {
  const current = await queryOne(`${TASK_SELECT} WHERE pt.id = ?`, [taskId]);
  if (!current) throw notFound('Project task not found');
  await requireMember(user, current.projectId);
  await requireAssignee(current.projectId, payload.assigneeId);
  await buildUpdate('project_tasks', taskId, {
    assignee_id: payload.assigneeId,
    title: payload.title,
    description: payload.description,
    status: payload.status,
    priority: payload.priority,
    due_at: payload.dueAt,
  });
  return getTaskRow(taskId, current.projectId);
}

export async function deleteTask(user, taskId) {
  const task = await queryOne(`${TASK_SELECT} WHERE pt.id = ?`, [taskId]);
  if (!task) throw notFound('Project task not found');
  await requireMember(user, task.projectId);
  await query('DELETE FROM project_tasks WHERE id = ? AND project_id = ?', [taskId, task.projectId]);
  return { id: Number(taskId) };
}

export async function listMilestones(user, projectId) {
  await requireProject(user, projectId);
  return query(`${MILESTONE_SELECT} WHERE project_id = ? ORDER BY due_at IS NULL, due_at, id`, [projectId]);
}

export async function createMilestone(user, projectId, payload) {
  await requireMember(user, projectId);
  const status = payload.status || 'pending';
  const milestoneId = await transaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO project_milestones (project_id, title, description, status, due_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        payload.title.trim(),
        payload.description || null,
        status,
        payload.dueAt || null,
        status === 'completed' ? new Date() : null,
      ],
    );
    return result.insertId;
  });
  const milestone = await getMilestoneRow(milestoneId, projectId);
  const { project } = await requireProject(user, projectId);
  await notifyProjectMembers(projectId, {
    type: 'project_milestone',
    title: 'New project milestone',
    body: `${user.full_name} added "${milestone.title}" to "${project.title}".`,
    link: `/projects/${projectId}`,
  });
  return milestone;
}

export async function updateMilestone(user, milestoneId, payload) {
  const current = await queryOne(`${MILESTONE_SELECT} WHERE id = ?`, [milestoneId]);
  if (!current) throw notFound('Project milestone not found');
  await requireMember(user, current.projectId);
  const status = payload.status ?? current.status;
  await buildUpdate('project_milestones', milestoneId, {
    title: payload.title,
    description: payload.description,
    status,
    due_at: payload.dueAt,
    completed_at: status === 'completed' ? (current.completedAt || new Date()) : status === 'pending' ? null : undefined,
  });
  return getMilestoneRow(milestoneId, current.projectId);
}

export async function deleteMilestone(user, milestoneId) {
  const milestone = await queryOne(`${MILESTONE_SELECT} WHERE id = ?`, [milestoneId]);
  if (!milestone) throw notFound('Project milestone not found');
  await requireMember(user, milestone.projectId);
  await query('DELETE FROM project_milestones WHERE id = ? AND project_id = ?', [milestoneId, milestone.projectId]);
  return { id: Number(milestoneId) };
}

export async function listDocuments(user, projectId) {
  await requireProject(user, projectId);
  return query(`${DOCUMENT_SELECT} WHERE pd.project_id = ? ORDER BY pd.created_at DESC`, [projectId]);
}

export async function createDocument(user, projectId, payload, filePath) {
  await requireMember(user, projectId);
  if (!filePath && !payload.url) throw badRequest('A document file or URL is required');
  const result = await query(
    'INSERT INTO project_documents (project_id, uploader_id, title, file_path, url) VALUES (?, ?, ?, ?, ?)',
    [projectId, user.id, payload.title.trim(), filePath || null, payload.url || null],
  );
  return queryOne(`${DOCUMENT_SELECT} WHERE pd.id = ?`, [result.insertId]);
}

export async function deleteDocument(user, documentId) {
  const document = await queryOne('SELECT id, project_id AS projectId, uploader_id AS uploaderId FROM project_documents WHERE id = ?', [documentId]);
  if (!document) throw notFound('Document not found');
  const { project, admin, membership } = await requireProject(user, document.projectId);
  if (!membership && !admin) throw forbidden('Only project members can perform this action');
  const uploader = Number(document.uploaderId) === Number(user.id);
  const owner = Number(project.ownerId) === Number(user.id);
  if (!uploader && !owner && !admin) throw forbidden('You do not have permission to delete this document');
  await query('DELETE FROM project_documents WHERE id = ?', [documentId]);
  return { id: Number(documentId) };
}

export async function updateProgress(user, projectId) {
  await requireOwnerOrAdmin(user, projectId);
  const progress = await transaction(async (connection) => {
    const [taskRows] = await connection.execute(
      "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END), 0) AS done FROM project_tasks WHERE project_id = ?",
      [projectId],
    );
    const [milestoneRows] = await connection.execute(
      "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS done FROM project_milestones WHERE project_id = ?",
      [projectId],
    );
    const task = taskRows[0];
    const milestone = milestoneRows[0];
    const parts = [];
    if (Number(task.total) > 0) parts.push((Number(task.done) / Number(task.total)) * 100);
    if (Number(milestone.total) > 0) parts.push((Number(milestone.done) / Number(milestone.total)) * 100);
    const value = parts.length ? Math.round(parts.reduce((sum, part) => sum + part, 0) / parts.length) : 0;
    await connection.execute('UPDATE projects SET progress = ? WHERE id = ?', [value, projectId]);
    return value;
  });
  return { id: Number(projectId), progress };
}
