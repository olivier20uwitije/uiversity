import { query, queryOne } from '../../config/database.js';
import { badRequest, notFound } from '../../utils/ApiError.js';
import { getPagination, buildPagination } from '../../utils/response.js';

const TIMETABLE_SELECT = `SELECT te.id, te.course_id AS courseId, te.title, te.event_type AS eventType,
  te.location, te.start_at AS startAt, te.end_at AS endAt, te.description, te.created_at AS createdAt,
  c.title AS courseTitle, c.color AS courseColor
  FROM timetable_events te LEFT JOIN courses c ON c.id = te.course_id`;

const SESSION_SELECT = `SELECT ss.id, ss.course_id AS courseId, ss.task_id AS taskId, ss.title,
  ss.started_at AS startedAt, ss.ended_at AS endedAt, ss.duration_minutes AS durationMinutes,
  ss.notes, ss.created_at AS createdAt, c.title AS courseTitle, t.title AS taskTitle
  FROM study_sessions ss
  LEFT JOIN courses c ON c.id = ss.course_id
  LEFT JOIN tasks t ON t.id = ss.task_id`;

const toDateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const addDays = (date, days) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const minutesBetween = (startedAt, endedAt) => Math.max(0, Math.round((new Date(endedAt) - new Date(startedAt)) / 60000));

const getOwnedTimetable = async (userId, eventId) => {
  const event = await queryOne(`${TIMETABLE_SELECT} WHERE te.id = ? AND te.user_id = ?`, [eventId, userId]);
  if (!event) throw notFound('Timetable event not found');
  return event;
};

const getOwnedSession = async (userId, sessionId) => {
  const session = await queryOne(`${SESSION_SELECT} WHERE ss.id = ? AND ss.user_id = ?`, [sessionId, userId]);
  if (!session) throw notFound('Study session not found');
  return session;
};

const assertOwnedTask = async (userId, taskId) => {
  if (!taskId) return;
  const task = await queryOne('SELECT id FROM tasks WHERE id = ? AND user_id = ?', [taskId, userId]);
  if (!task) throw badRequest('Selected task does not belong to you');
};

const lastSevenDays = async (userId) => {
  const [sessions, tasks] = await Promise.all([
    query(
      `SELECT DATE(started_at) AS day, COALESCE(SUM(duration_minutes), 0) AS minutes, COUNT(*) AS sessions
       FROM study_sessions
       WHERE user_id = ? AND started_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       GROUP BY DATE(started_at)`,
      [userId],
    ),
    query(
      `SELECT DATE(completed_at) AS day, COUNT(*) AS completed
       FROM tasks
       WHERE user_id = ? AND completed_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       GROUP BY DATE(completed_at)`,
      [userId],
    ),
  ]);
  const sessionMap = new Map(sessions.map((row) => [toDateKey(new Date(row.day)), row]));
  const taskMap = new Map(tasks.map((row) => [toDateKey(new Date(row.day)), row]));
  const result = [];
  for (let index = 6; index >= 0; index -= 1) {
    const date = addDays(new Date(), -index);
    const key = toDateKey(date);
    const session = sessionMap.get(key);
    const task = taskMap.get(key);
    result.push({
      date: key,
      label: date.toLocaleDateString('en-US', { weekday: 'short' }),
      minutes: Number(session?.minutes || 0),
      sessions: Number(session?.sessions || 0),
      tasksCompleted: Number(task?.completed || 0),
    });
  }
  return result;
};

export async function getOverview(userId) {
  const [
    todayTimetable,
    upcomingTasks,
    upcomingAssignments,
    upcomingExams,
    taskDeadlines,
    assignmentDeadlines,
    examDeadlines,
    todayStudy,
    weekStudy,
    activeSessions,
  ] = await Promise.all([
    query(
      `SELECT te.id, te.title, te.event_type AS eventType, te.location, te.start_at AS startAt, te.end_at AS endAt,
        c.title AS courseTitle, c.color AS courseColor
       FROM timetable_events te LEFT JOIN courses c ON c.id = te.course_id
       WHERE te.user_id = ? AND DATE(te.start_at) = CURDATE() ORDER BY te.start_at`,
      [userId],
    ),
    query(
      `SELECT t.id, t.title, t.category, t.priority, t.status, t.due_at AS dueAt, c.title AS courseTitle
       FROM tasks t LEFT JOIN courses c ON c.id = t.course_id
       WHERE t.user_id = ? AND t.status <> 'completed'
       ORDER BY t.due_at IS NULL, t.due_at LIMIT 8`,
      [userId],
    ),
    query(
      `SELECT a.id, a.title, a.due_at AS dueAt, c.title AS courseTitle, c.color AS courseColor,
        CASE WHEN s.id IS NOT NULL THEN 1 ELSE 0 END AS submitted
       FROM assignments a
       JOIN student_courses sc ON sc.course_id = a.course_id AND sc.student_id = ?
       LEFT JOIN courses c ON c.id = a.course_id
       LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = ?
       WHERE a.due_at >= NOW() AND a.status = 'published'
       ORDER BY a.due_at LIMIT 8`,
      [userId, userId],
    ),
    query(
      `SELECT e.id, e.title, e.exam_date AS examDate, e.start_time AS startTime, e.end_time AS endTime,
        e.location, c.title AS courseTitle
       FROM exams e
       JOIN student_courses sc ON sc.course_id = e.course_id AND sc.student_id = ?
       LEFT JOIN courses c ON c.id = e.course_id
       WHERE e.exam_date >= CURDATE() ORDER BY e.exam_date LIMIT 8`,
      [userId],
    ),
    query(
      `SELECT t.id, t.title, t.due_at AS dueAt, c.title AS courseTitle
       FROM tasks t LEFT JOIN courses c ON c.id = t.course_id
       WHERE t.user_id = ? AND t.status <> 'completed' AND t.due_at BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 7 DAY)`,
      [userId],
    ),
    query(
      `SELECT a.id, a.title, a.due_at AS dueAt, c.title AS courseTitle
       FROM assignments a
       JOIN student_courses sc ON sc.course_id = a.course_id AND sc.student_id = ?
       LEFT JOIN courses c ON c.id = a.course_id
       WHERE a.status = 'published' AND a.due_at BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 7 DAY)`,
      [userId],
    ),
    query(
      `SELECT e.id, e.title, e.exam_date AS examDate, e.start_time AS startTime, c.title AS courseTitle
       FROM exams e
       JOIN student_courses sc ON sc.course_id = e.course_id AND sc.student_id = ?
       LEFT JOIN courses c ON c.id = e.course_id
       WHERE e.exam_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)`,
      [userId],
    ),
    queryOne(
      'SELECT COALESCE(SUM(duration_minutes), 0) AS minutes, COUNT(*) AS sessions FROM study_sessions WHERE user_id = ? AND DATE(started_at) = CURDATE()',
      [userId],
    ),
    queryOne(
      'SELECT COALESCE(SUM(duration_minutes), 0) AS minutes, COUNT(*) AS sessions FROM study_sessions WHERE user_id = ? AND started_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)',
      [userId],
    ),
    queryOne('SELECT COUNT(*) AS count FROM study_sessions WHERE user_id = ? AND ended_at IS NULL', [userId]),
  ]);

  const deadlines = [
    ...taskDeadlines.map((task) => ({ type: 'task', id: task.id, title: task.title, dueAt: task.dueAt, courseTitle: task.courseTitle })),
    ...assignmentDeadlines.map((assignment) => ({ type: 'assignment', id: assignment.id, title: assignment.title, dueAt: assignment.dueAt, courseTitle: assignment.courseTitle })),
    ...examDeadlines.map((exam) => ({ type: 'exam', id: exam.id, title: exam.title, dueAt: exam.examDate, courseTitle: exam.courseTitle })),
  ].sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));

  return {
    todayTimetable,
    upcomingTasks,
    upcomingAssignments: upcomingAssignments.map((assignment) => ({ ...assignment, submitted: Boolean(assignment.submitted) })),
    upcomingExams,
    deadlines,
    studySummary: {
      todayMinutes: Number(todayStudy.minutes),
      todaySessions: Number(todayStudy.sessions),
      weekMinutes: Number(weekStudy.minutes),
      weekSessions: Number(weekStudy.sessions),
      activeSessions: Number(activeSessions.count),
    },
  };
}

export async function getCalendar(userId, { view = 'month', date }) {
  const base = date ? new Date(`${date}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) throw badRequest('Invalid calendar date');
  const day = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  let start;
  let end;
  if (view === 'day') {
    start = day;
    end = addDays(start, 1);
  } else if (view === 'week') {
    start = addDays(day, -((day.getDay() + 6) % 7));
    end = addDays(start, 7);
  } else {
    start = new Date(base.getFullYear(), base.getMonth(), 1);
    end = new Date(base.getFullYear(), base.getMonth() + 1, 1);
  }
  const startAt = `${toDateKey(start)} 00:00:00`;
  const endAt = `${toDateKey(end)} 00:00:00`;

  const [tasks, assignments, exams, timetable] = await Promise.all([
    query(
      `SELECT t.id, t.title, t.category, t.priority, t.status, t.due_at AS dueAt, t.course_id AS courseId, c.title AS courseTitle
       FROM tasks t LEFT JOIN courses c ON c.id = t.course_id
       WHERE t.user_id = ? AND t.due_at >= ? AND t.due_at < ? ORDER BY t.due_at`,
      [userId, startAt, endAt],
    ),
    query(
      `SELECT a.id, a.title, a.due_at AS dueAt, a.course_id AS courseId, c.title AS courseTitle, c.color AS courseColor,
        CASE WHEN s.id IS NOT NULL THEN 1 ELSE 0 END AS submitted
       FROM assignments a
       JOIN student_courses sc ON sc.course_id = a.course_id AND sc.student_id = ?
       LEFT JOIN courses c ON c.id = a.course_id
       LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = ?
       WHERE a.status = 'published' AND a.due_at >= ? AND a.due_at < ?`,
      [userId, userId, startAt, endAt],
    ),
    query(
      `SELECT e.id, e.title, e.exam_date AS examDate, e.start_time AS startTime, e.end_time AS endTime,
        e.location, e.course_id AS courseId, c.title AS courseTitle
       FROM exams e
       JOIN student_courses sc ON sc.course_id = e.course_id AND sc.student_id = ?
       LEFT JOIN courses c ON c.id = e.course_id
       WHERE e.exam_date >= ? AND e.exam_date < ?`,
      [userId, toDateKey(start), toDateKey(end)],
    ),
    query(
      `SELECT te.id, te.title, te.event_type AS eventType, te.location, te.start_at AS startAt, te.end_at AS endAt,
        te.course_id AS courseId, c.title AS courseTitle, c.color AS courseColor
       FROM timetable_events te LEFT JOIN courses c ON c.id = te.course_id
       WHERE te.user_id = ? AND te.start_at < ? AND te.end_at >= ?`,
      [userId, endAt, startAt],
    ),
  ]);

  const events = [
    ...timetable.map((event) => ({
      type: 'timetable', id: event.id, title: event.title, startAt: event.startAt, endAt: event.endAt,
      eventType: event.eventType, location: event.location, courseId: event.courseId,
      courseTitle: event.courseTitle, courseColor: event.courseColor,
    })),
    ...tasks.map((task) => ({
      type: 'task', id: task.id, title: task.title, startAt: task.dueAt, endAt: task.dueAt,
      category: task.category, priority: task.priority, status: task.status,
      courseId: task.courseId, courseTitle: task.courseTitle,
    })),
    ...assignments.map((assignment) => ({
      type: 'assignment', id: assignment.id, title: assignment.title, startAt: assignment.dueAt, endAt: assignment.dueAt,
      submitted: Boolean(assignment.submitted), courseId: assignment.courseId,
      courseTitle: assignment.courseTitle, courseColor: assignment.courseColor,
    })),
    ...exams.map((exam) => {
      const examDay = toDateKey(new Date(exam.examDate));
      return {
        type: 'exam', id: exam.id, title: exam.title,
        startAt: `${examDay} ${exam.startTime || '09:00:00'}`,
        endAt: exam.endTime ? `${examDay} ${exam.endTime}` : null,
        location: exam.location, courseId: exam.courseId, courseTitle: exam.courseTitle,
      };
    }),
  ].sort((a, b) => new Date(a.startAt) - new Date(b.startAt));

  return { view, date: toDateKey(base), range: { start: startAt, end: endAt }, events };
}

export async function listTimetable(userId, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['te.user_id = ?'];
  const params = [userId];
  if (filters.from) {
    where.push('te.start_at >= ?');
    params.push(new Date(filters.from));
  }
  if (filters.to) {
    where.push('te.start_at <= ?');
    params.push(new Date(filters.to));
  }
  if (filters.courseId) {
    where.push('te.course_id = ?');
    params.push(Number(filters.courseId));
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM timetable_events te WHERE ${whereSql}`, params);
  const rows = await query(
    `${TIMETABLE_SELECT} WHERE ${whereSql} ORDER BY te.start_at LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return { items: rows, pagination: buildPagination(Number(countRow.total), page, limit) };
}

export async function createTimetableEvent(userId, payload) {
  const startAt = new Date(payload.startAt);
  const endAt = new Date(payload.endAt);
  if (endAt <= startAt) throw badRequest('endAt must be after startAt');
  const result = await query(
    'INSERT INTO timetable_events (user_id, course_id, title, event_type, location, start_at, end_at, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      userId,
      payload.courseId || null,
      payload.title.trim(),
      payload.eventType || 'class',
      payload.location || null,
      startAt,
      endAt,
      payload.description || null,
    ],
  );
  return getOwnedTimetable(userId, result.insertId);
}

export async function updateTimetableEvent(userId, eventId, payload) {
  const current = await getOwnedTimetable(userId, eventId);
  const startAt = payload.startAt ? new Date(payload.startAt) : current.startAt;
  const endAt = payload.endAt ? new Date(payload.endAt) : current.endAt;
  if (new Date(endAt) <= new Date(startAt)) throw badRequest('endAt must be after startAt');
  await query(
    'UPDATE timetable_events SET course_id = ?, title = ?, event_type = ?, location = ?, start_at = ?, end_at = ?, description = ? WHERE id = ? AND user_id = ?',
    [
      payload.courseId !== undefined ? payload.courseId : current.courseId,
      payload.title ?? current.title,
      payload.eventType ?? current.eventType,
      payload.location !== undefined ? payload.location : current.location,
      startAt,
      endAt,
      payload.description !== undefined ? payload.description : current.description,
      eventId,
      userId,
    ],
  );
  return getOwnedTimetable(userId, eventId);
}

export async function deleteTimetableEvent(userId, eventId) {
  await getOwnedTimetable(userId, eventId);
  await query('DELETE FROM timetable_events WHERE id = ? AND user_id = ?', [eventId, userId]);
  return { id: eventId };
}

export async function listStudySessions(userId, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['ss.user_id = ?'];
  const params = [userId];
  if (filters.from) {
    where.push('ss.started_at >= ?');
    params.push(new Date(filters.from));
  }
  if (filters.to) {
    where.push('ss.started_at <= ?');
    params.push(new Date(filters.to));
  }
  if (filters.courseId) {
    where.push('ss.course_id = ?');
    params.push(Number(filters.courseId));
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM study_sessions ss WHERE ${whereSql}`, params);
  const rows = await query(
    `${SESSION_SELECT} WHERE ${whereSql} ORDER BY ss.started_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return { items: rows, pagination: buildPagination(Number(countRow.total), page, limit) };
}

export async function createStudySession(userId, payload) {
  const startedAt = new Date(payload.startedAt);
  const endedAt = payload.endedAt ? new Date(payload.endedAt) : null;
  if (endedAt && endedAt < startedAt) throw badRequest('endedAt must be after startedAt');
  await assertOwnedTask(userId, payload.taskId);
  const durationMinutes = payload.durationMinutes ?? (endedAt ? minutesBetween(startedAt, endedAt) : 0);
  const result = await query(
    'INSERT INTO study_sessions (user_id, course_id, task_id, title, started_at, ended_at, duration_minutes, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      userId,
      payload.courseId || null,
      payload.taskId || null,
      payload.title.trim(),
      startedAt,
      endedAt,
      durationMinutes,
      payload.notes || null,
    ],
  );
  return getOwnedSession(userId, result.insertId);
}

export async function updateStudySession(userId, sessionId, payload) {
  const current = await getOwnedSession(userId, sessionId);
  const startedAt = payload.startedAt ? new Date(payload.startedAt) : current.startedAt;
  const endedAt = payload.endedAt !== undefined ? (payload.endedAt ? new Date(payload.endedAt) : null) : current.endedAt;
  if (endedAt && new Date(endedAt) < new Date(startedAt)) throw badRequest('endedAt must be after startedAt');
  await assertOwnedTask(userId, payload.taskId);
  const durationMinutes = payload.durationMinutes !== undefined
    ? payload.durationMinutes
    : (endedAt ? minutesBetween(startedAt, endedAt) : current.durationMinutes);
  await query(
    'UPDATE study_sessions SET course_id = ?, task_id = ?, title = ?, started_at = ?, ended_at = ?, duration_minutes = ?, notes = ? WHERE id = ? AND user_id = ?',
    [
      payload.courseId !== undefined ? payload.courseId : current.courseId,
      payload.taskId !== undefined ? payload.taskId : current.taskId,
      payload.title ?? current.title,
      startedAt,
      endedAt,
      durationMinutes,
      payload.notes !== undefined ? payload.notes : current.notes,
      sessionId,
      userId,
    ],
  );
  return getOwnedSession(userId, sessionId);
}

export async function deleteStudySession(userId, sessionId) {
  await getOwnedSession(userId, sessionId);
  await query('DELETE FROM study_sessions WHERE id = ? AND user_id = ?', [sessionId, userId]);
  return { id: sessionId };
}

export async function getStats(userId) {
  const [totals, daily, taskStats, tasksByCategory, studyByCourse, settings] = await Promise.all([
    queryOne(
      `SELECT COUNT(*) AS sessions, COALESCE(SUM(duration_minutes), 0) AS totalMinutes,
        COALESCE(ROUND(AVG(duration_minutes)), 0) AS averageMinutes
       FROM study_sessions WHERE user_id = ?`,
      [userId],
    ),
    lastSevenDays(userId),
    queryOne(
      `SELECT COUNT(*) AS total, COALESCE(SUM(status = 'completed'), 0) AS completed,
        COALESCE(SUM(status <> 'completed'), 0) AS pending
       FROM tasks WHERE user_id = ?`,
      [userId],
    ),
    query(
      `SELECT category, COUNT(*) AS total, COALESCE(SUM(status = 'completed'), 0) AS completed
       FROM tasks WHERE user_id = ? GROUP BY category`,
      [userId],
    ),
    query(
      `SELECT c.id AS courseId, c.title AS courseTitle, COALESCE(SUM(ss.duration_minutes), 0) AS minutes, COUNT(*) AS sessions
       FROM study_sessions ss LEFT JOIN courses c ON c.id = ss.course_id
       WHERE ss.user_id = ? GROUP BY c.id, c.title ORDER BY minutes DESC LIMIT 8`,
      [userId],
    ),
    queryOne('SELECT weekly_study_goal_hours AS goalHours FROM user_settings WHERE user_id = ?', [userId]),
  ]);

  const weekMinutes = daily.reduce((sum, day) => sum + day.minutes, 0);
  const weekSessions = daily.reduce((sum, day) => sum + day.sessions, 0);
  const goalHours = Number(settings?.goalHours || 12);
  const totalTasks = Number(taskStats.total);
  const completedTasks = Number(taskStats.completed);

  return {
    totals: {
      sessions: Number(totals.sessions),
      totalMinutes: Number(totals.totalMinutes),
      totalHours: Number((Number(totals.totalMinutes) / 60).toFixed(1)),
      averageSessionMinutes: Number(totals.averageMinutes),
    },
    thisWeek: {
      minutes: weekMinutes,
      hours: Number((weekMinutes / 60).toFixed(1)),
      sessions: weekSessions,
      goalHours,
      goalProgress: goalHours ? Math.min(100, Math.round((weekMinutes / (goalHours * 60)) * 100)) : 0,
    },
    tasks: {
      total: totalTasks,
      completed: completedTasks,
      pending: Number(taskStats.pending),
      completionRate: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
    },
    daily,
    tasksByCategory: tasksByCategory.map((row) => ({
      category: row.category,
      total: Number(row.total),
      completed: Number(row.completed),
    })),
    studyByCourse: studyByCourse.map((row) => ({
      courseId: row.courseId,
      courseTitle: row.courseTitle || 'General study',
      minutes: Number(row.minutes),
      sessions: Number(row.sessions),
    })),
  };
}
