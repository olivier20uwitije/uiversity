import { query, queryOne, transaction } from '../../config/database.js';
import { badRequest, conflict, forbidden, notFound } from '../../utils/ApiError.js';
import { buildPagination, getPagination } from '../../utils/response.js';
import { boolValue, sanitizeSearch } from '../../utils/constants.js';
import { isAdmin } from '../../middleware/authorize.js';
import { notifyUsers } from '../../services/notificationService.js';

const MENTOR_SELECT = `SELECT m.id, m.user_id AS userId, m.headline, m.expertise, m.skills,
  m.experience_years AS experienceYears, m.availability, m.description,
  m.is_available AS isAvailable, m.created_at AS createdAt, m.updated_at AS updatedAt,
  u.full_name AS fullName, u.avatar_url AS avatarUrl, u.bio, u.degree_program AS degreeProgram,
  u.academic_year AS academicYear, u.university_id AS universityId, u.faculty_id AS facultyId,
  u.department_id AS departmentId, u.career_interest AS careerInterest
  FROM mentors m JOIN users u ON u.id = m.user_id`;

const REQUEST_SELECT = `SELECT mr.id, mr.mentor_id AS mentorId, mr.student_id AS studentId,
  mr.message, mr.goal, mr.status, mr.created_at AS createdAt, mr.updated_at AS updatedAt,
  m.user_id AS mentorUserId, m.headline AS mentorHeadline,
  u.full_name AS studentName, u.avatar_url AS studentAvatar,
  mu.full_name AS mentorName, mu.avatar_url AS mentorAvatar
  FROM mentorship_requests mr
  JOIN mentors m ON m.id = mr.mentor_id
  JOIN users u ON u.id = mr.student_id
  JOIN users mu ON mu.id = m.user_id`;

const SESSION_SELECT = `SELECT ms.id, ms.mentorship_request_id AS requestId, ms.mentor_id AS mentorId,
  ms.student_id AS studentId, ms.title, ms.scheduled_at AS scheduledAt,
  ms.duration_minutes AS durationMinutes, ms.meeting_link AS meetingLink, ms.notes, ms.status,
  ms.created_at AS createdAt, m.user_id AS mentorUserId,
  u.full_name AS studentName, mu.full_name AS mentorName
  FROM mentorship_sessions ms
  JOIN mentors m ON m.id = ms.mentor_id
  JOIN users u ON u.id = ms.student_id
  JOIN users mu ON mu.id = m.user_id`;

const getMentorRow = async (mentorId) => {
  const mentor = await queryOne(`${MENTOR_SELECT} WHERE m.id = ?`, [mentorId]);
  if (!mentor) throw notFound('Mentor not found');
  return mentor;
};

const getRequestRow = async (requestId) => {
  const request = await queryOne(`${REQUEST_SELECT} WHERE mr.id = ?`, [requestId]);
  if (!request) throw notFound('Mentorship request not found');
  return request;
};

const getSessionRow = async (sessionId) => {
  const session = await queryOne(`${SESSION_SELECT} WHERE ms.id = ?`, [sessionId]);
  if (!session) throw notFound('Mentorship session not found');
  return session;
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

const getParty = (user, row) => ({
  isStudent: Number(row.studentId) === Number(user.id),
  isMentor: Number(row.mentorUserId) === Number(user.id),
});

const requireParty = (user, row, mentorOnly = false, studentOnly = false) => {
  const party = getParty(user, row);
  if (isAdmin(user)) return party;
  if (mentorOnly && !party.isMentor) throw forbidden('Only the mentor can perform this action');
  if (studentOnly && !party.isStudent) throw forbidden('Only the student can perform this action');
  if (!party.isMentor && !party.isStudent) throw forbidden('You do not have access to this mentorship');
  return party;
};

const otherPartyId = (row, party) => (party.isStudent ? row.mentorUserId : row.studentId);

export async function listMentors(filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['1 = 1'];
  const params = [];
  if (filters.search) {
    const term = sanitizeSearch(filters.search);
    where.push('(m.expertise LIKE ? OR m.skills LIKE ? OR m.headline LIKE ? OR u.career_interest LIKE ?)');
    params.push(term, term, term, term);
  }
  if (filters.available !== undefined) {
    where.push('m.is_available = ?');
    params.push(boolValue(filters.available) ? 1 : 0);
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM mentors m JOIN users u ON u.id = m.user_id WHERE ${whereSql}`,
    params,
  );
  const rows = await query(
    `${MENTOR_SELECT} WHERE ${whereSql} ORDER BY m.is_available DESC, m.created_at DESC, m.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return {
    items: rows.map((row) => ({ ...row, isAvailable: Boolean(row.isAvailable) })),
    pagination: buildPagination(Number(countRow.total), page, limit),
  };
}

export function getMentor(mentorId) {
  return getMentorRow(mentorId);
}

const profileValues = (payload) => ({
  headline: payload.headline,
  expertise: payload.expertise,
  skills: payload.skills,
  experience_years: payload.experienceYears,
  availability: payload.availability,
  description: payload.description,
  is_available: payload.isAvailable === undefined ? undefined : (boolValue(payload.isAvailable) ? 1 : 0),
});

export async function saveProfile(user, payload) {
  if (user.role !== 'mentor' && !isAdmin(user)) throw forbidden('Only mentors can manage a mentor profile');
  const existing = await queryOne('SELECT id FROM mentors WHERE user_id = ?', [user.id]);
  const values = profileValues(payload);
  if (existing) {
    await buildUpdate('mentors', existing.id, values);
    return getMentorRow(existing.id);
  }
  if (!payload.headline) throw badRequest('A headline is required to create a mentor profile');
  const result = await query(
    `INSERT INTO mentors (user_id, headline, expertise, skills, experience_years, availability, description, is_available)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.id,
      payload.headline.trim(),
      payload.expertise || null,
      payload.skills || null,
      payload.experienceYears || 0,
      payload.availability || null,
      payload.description || null,
      values.is_available === undefined ? 1 : values.is_available,
    ],
  );
  return getMentorRow(result.insertId);
}

export async function listRequests(user, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['(mr.student_id = ? OR m.user_id = ?)'];
  const params = [user.id, user.id];
  if (filters.status) {
    where.push('mr.status = ?');
    params.push(String(filters.status));
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM mentorship_requests mr JOIN mentors m ON m.id = mr.mentor_id WHERE ${whereSql}`,
    params,
  );
  const rows = await query(
    `${REQUEST_SELECT} WHERE ${whereSql} ORDER BY mr.updated_at DESC, mr.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return {
    items: rows.map((row) => ({ ...row, viewAs: Number(row.studentId) === Number(user.id) ? 'student' : 'mentor' })),
    pagination: buildPagination(Number(countRow.total), page, limit),
  };
}

export async function sendRequest(user, mentorId, payload) {
  let mentor = await queryOne(`${MENTOR_SELECT} WHERE m.id = ?`, [mentorId]);
  if (!mentor) mentor = await queryOne(`${MENTOR_SELECT} WHERE m.user_id = ?`, [mentorId]);
  if (!mentor) throw notFound('Mentor not found');
  if (Number(mentor.userId) === Number(user.id)) throw badRequest('You cannot request mentorship from yourself');
  const targetMentorId = mentor.id;
  const requestId = await transaction(async (connection) => {
    const [pending] = await connection.execute(
      "SELECT id FROM mentorship_requests WHERE mentor_id = ? AND student_id = ? AND status = 'pending'",
      [targetMentorId, user.id],
    );
    if (pending.length) throw conflict('You already have a pending request with this mentor');
    const [result] = await connection.execute(
      `INSERT INTO mentorship_requests (mentor_id, student_id, message, goal, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [targetMentorId, user.id, payload.message.trim(), payload.goal.trim()],
    );
    return result.insertId;
  });
  await notifyUsers([mentor.userId], {
    type: 'mentorship_request',
    title: 'New mentorship request',
    body: `${user.full_name} sent you a mentorship request: ${payload.goal.trim()}`,
    link: '/mentorship/requests',
  });
  return getRequestRow(requestId);
}

const changeStatus = async (user, requestId, status, options) => {
  const current = await getRequestRow(requestId);
  const party = requireParty(user, current, options.mentorOnly, options.studentOnly);
  if (options.allowedStatuses && !options.allowedStatuses.includes(current.status)) {
    throw conflict(`This request cannot be changed from status "${current.status}"`);
  }
  await query('UPDATE mentorship_requests SET status = ? WHERE id = ?', [status, requestId]);
  return { current, party };
};

export async function acceptRequest(user, requestId) {
  const { current } = await changeStatus(user, requestId, 'accepted', {
    mentorOnly: true,
    allowedStatuses: ['pending'],
  });
  await notifyUsers([current.studentId], {
    type: 'mentorship_request',
    title: 'Mentorship request accepted',
    body: `${current.mentorName || 'Your mentor'} accepted your mentorship request.`,
    link: '/mentorship/requests',
  });
  return getRequestRow(requestId);
}

export async function declineRequest(user, requestId) {
  const { current } = await changeStatus(user, requestId, 'declined', {
    mentorOnly: true,
    allowedStatuses: ['pending'],
  });
  await notifyUsers([current.studentId], {
    type: 'mentorship_request',
    title: 'Mentorship request declined',
    body: `${current.mentorName || 'Your mentor'} declined your mentorship request.`,
    link: '/mentorship/requests',
  });
  return getRequestRow(requestId);
}

export async function completeRequest(user, requestId) {
  const { current, party } = await changeStatus(user, requestId, 'completed', {
    allowedStatuses: ['accepted', 'active'],
  });
  await notifyUsers([otherPartyId(current, party)], {
    type: 'mentorship_request',
    title: 'Mentorship completed',
    body: `${user.full_name} marked your mentorship as completed.`,
    link: '/mentorship/requests',
  });
  return getRequestRow(requestId);
}

export async function listSessions(user, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['(ms.student_id = ? OR m.user_id = ?)'];
  const params = [user.id, user.id];
  if (filters.status) {
    where.push('ms.status = ?');
    params.push(String(filters.status));
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM mentorship_sessions ms JOIN mentors m ON m.id = ms.mentor_id WHERE ${whereSql}`,
    params,
  );
  const rows = await query(
    `${SESSION_SELECT} WHERE ${whereSql}
     ORDER BY (ms.scheduled_at >= NOW()) DESC, ms.scheduled_at ASC, ms.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return {
    items: rows,
    pagination: buildPagination(Number(countRow.total), page, limit),
  };
}

export async function createSession(user, requestId, payload) {
  const request = await getRequestRow(requestId);
  const party = requireParty(user, request);
  if (!['accepted', 'active'].includes(request.status)) {
    throw badRequest('Sessions can only be created for an accepted mentorship request');
  }
  const sessionId = await transaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO mentorship_sessions
        (mentorship_request_id, mentor_id, student_id, title, scheduled_at, duration_minutes, meeting_link, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'scheduled')`,
      [
        requestId,
        request.mentorId,
        request.studentId,
        payload.title.trim(),
        payload.scheduledAt,
        payload.durationMinutes || 30,
        payload.meetingLink || null,
        payload.notes || null,
      ],
    );
    if (request.status === 'accepted') {
      await connection.execute("UPDATE mentorship_requests SET status = 'active' WHERE id = ?", [requestId]);
    }
    return result.insertId;
  });
  await notifyUsers([otherPartyId(request, party)], {
    type: 'mentorship_session',
    title: 'New mentorship session',
    body: `${user.full_name} scheduled "${payload.title.trim()}" for ${new Date(payload.scheduledAt).toLocaleString()}.`,
    link: '/mentorship/sessions',
  });
  return getSessionRow(sessionId);
}

export async function updateSession(user, sessionId, payload) {
  const session = await getSessionRow(sessionId);
  requireParty(user, session);
  await buildUpdate('mentorship_sessions', sessionId, {
    title: payload.title,
    scheduled_at: payload.scheduledAt,
    duration_minutes: payload.durationMinutes,
    meeting_link: payload.meetingLink,
    notes: payload.notes,
    status: payload.status,
  });
  return getSessionRow(sessionId);
}

export async function deleteSession(user, sessionId) {
  const session = await getSessionRow(sessionId);
  requireParty(user, session);
  await query('DELETE FROM mentorship_sessions WHERE id = ?', [sessionId]);
  return { id: Number(sessionId) };
}
