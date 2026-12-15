import { query, queryOne } from '../../config/database.js';
import { notFound } from '../../utils/ApiError.js';
import { aiConfigured } from '../../services/aiProvider.js';

const toName = (value) => String(value || '');

export const calculateProfileCompletion = (user) => {
  const fields = [
    user.full_name,
    user.email,
    user.university_id,
    user.faculty_id,
    user.department_id,
    user.degree_program,
    user.academic_year,
    user.career_interest,
    user.bio,
    user.phone,
    user.avatar_url,
  ];
  const filled = fields.filter((value) => value !== null && value !== undefined && String(value).trim() !== '').length;
  return Math.round((filled / fields.length) * 100);
};

const lastSevenDays = async (userId) => {
  const rows = await query(
    `SELECT DATE(started_at) AS day, COALESCE(SUM(duration_minutes), 0) AS minutes, COUNT(*) AS sessions
     FROM study_sessions
     WHERE user_id = ? AND started_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
     GROUP BY DATE(started_at) ORDER BY day`,
    [userId],
  );
  const tasks = await query(
    `SELECT DATE(completed_at) AS day, COUNT(*) AS completed
     FROM tasks
     WHERE user_id = ? AND completed_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
     GROUP BY DATE(completed_at)`,
    [userId],
  );
  const sessionMap = new Map(rows.map((row) => [toName(row.day), row]));
  const taskMap = new Map(tasks.map((row) => [toName(row.day), row]));
  const result = [];
  for (let index = 6; index >= 0; index -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - index);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const session = sessionMap.get(key);
    const task = taskMap.get(key);
    result.push({
      date: key,
      label: date.toLocaleDateString('en-US', { weekday: 'short' }),
      minutes: Number(session?.minutes || 0),
      sessions: Number(session?.sessions || 0),
      tasks: Number(task?.completed || 0),
    });
  }
  return result;
};

export async function getDashboard(userId) {
  const user = await queryOne('SELECT * FROM users WHERE id = ?', [userId]);
  if (!user) throw notFound('Student profile not found');

  const [
    todaySchedule,
    upcomingAssignments,
    upcomingExams,
    tasks,
    courses,
    skills,
    projects,
    recommendations,
    notifications,
    activities,
    weeklyProductivity,
    studyTrend,
    skillChart,
    academicActivity,
  ] = await Promise.all([
    query(
      `SELECT te.id, te.title, te.event_type AS eventType, te.location, te.start_at AS startAt, te.end_at AS endAt,
        c.title AS courseTitle, c.color AS courseColor
       FROM timetable_events te LEFT JOIN courses c ON c.id = te.course_id
       WHERE te.user_id = ? AND DATE(te.start_at) = CURDATE()
       ORDER BY te.start_at LIMIT 10`,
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
       ORDER BY a.due_at LIMIT 6`,
      [userId, userId],
    ),
    query(
      `SELECT e.id, e.title, e.exam_date AS examDate, e.start_time AS startTime, e.end_time AS endTime,
        e.location, c.title AS courseTitle
       FROM exams e
       JOIN student_courses sc ON sc.course_id = e.course_id AND sc.student_id = ?
       LEFT JOIN courses c ON c.id = e.course_id
       WHERE e.exam_date >= CURDATE()
       ORDER BY e.exam_date LIMIT 6`,
      [userId],
    ),
    query(
      `SELECT t.id, t.title, t.category, t.priority, t.status, t.due_at AS dueAt,
        c.title AS courseTitle
       FROM tasks t LEFT JOIN courses c ON c.id = t.course_id
       WHERE t.user_id = ?
       ORDER BY CASE t.status WHEN 'completed' THEN 1 ELSE 0 END, t.due_at IS NULL, t.due_at
       LIMIT 12`,
      [userId],
    ),
    query(
      `SELECT c.id, c.title, c.code, c.color, sc.progress, sc.status
       FROM student_courses sc JOIN courses c ON c.id = sc.course_id
       WHERE sc.student_id = ?
       ORDER BY sc.progress DESC LIMIT 8`,
      [userId],
    ),
    query(
      `SELECT s.id, s.name, s.category, us.level, us.self_rating AS selfRating, us.evidence_status AS evidenceStatus
       FROM user_skills us JOIN skills s ON s.id = us.skill_id
       WHERE us.user_id = ?
       ORDER BY us.self_rating DESC LIMIT 8`,
      [userId],
    ),
    query(
      `SELECT p.id, p.title, p.status, p.progress, p.category, pm.role
       FROM projects p JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?
       ORDER BY p.updated_at DESC LIMIT 6`,
      [userId],
    ),
    query(
      `SELECT id, type, title, description, action_link AS actionLink, reason
       FROM ai_recommendations WHERE user_id = ? AND status = 'active'
       ORDER BY created_at DESC LIMIT 5`,
      [userId],
    ),
    query(
      `SELECT id, type, title, body, link, priority, is_read AS isRead, created_at AS createdAt
       FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 6`,
      [userId],
    ),
    query(
      `SELECT id, activity_type AS activityType, title, created_at AS createdAt
       FROM learning_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 8`,
      [userId],
    ),
    lastSevenDays(userId),
    query(
      `SELECT YEARWEEK(started_at, 1) AS week_key,
        DATE(MIN(started_at)) AS week_start,
        ROUND(SUM(duration_minutes) / 60, 1) AS hours
       FROM study_sessions
       WHERE user_id = ? AND started_at >= DATE_SUB(CURDATE(), INTERVAL 42 DAY)
       GROUP BY YEARWEEK(started_at, 1) ORDER BY week_key`,
      [userId],
    ),
    query(
      `SELECT COALESCE(s.category, 'general') AS category,
        ROUND(AVG(us.self_rating), 1) AS average,
        COUNT(*) AS total
       FROM user_skills us LEFT JOIN skills s ON s.id = us.skill_id
       WHERE us.user_id = ? GROUP BY s.category`,
      [userId],
    ),
    query(
      `SELECT MONTH(created_at) AS month, COUNT(*) AS total
       FROM tasks WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY MONTH(created_at) ORDER BY month`,
      [userId],
    ),
  ]);

  const unreadCount = await queryOne('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0', [userId]);

  const stats = {
    profileCompletion: calculateProfileCompletion(user),
    activeCourses: courses.filter((course) => course.status === 'enrolled').length,
    pendingTasks: tasks.filter((task) => task.status !== 'completed').length,
    upcomingDeadlines: upcomingAssignments.length + upcomingExams.length,
    studyHoursThisWeek: Number((weeklyProductivity.reduce((sum, day) => sum + day.minutes, 0) / 60).toFixed(1)),
    averageCourseProgress: courses.length
      ? Math.round(courses.reduce((sum, course) => sum + Number(course.progress || 0), 0) / courses.length)
      : 0,
    averageSkillLevel: skills.length
      ? Number((skills.reduce((sum, skill) => sum + Number(skill.selfRating || 0), 0) / skills.length).toFixed(1))
      : 0,
    activeProjects: projects.filter((project) => ['idea', 'planning', 'in_progress', 'testing'].includes(project.status)).length,
    unreadNotifications: Number(unreadCount?.count || 0),
  };

  return {
    user: {
      id: user.id,
      fullName: user.full_name,
      role: user.role,
      careerInterest: user.career_interest,
      degreeProgram: user.degree_program,
      academicYear: user.academic_year,
    },
    stats,
    todaySchedule,
    upcomingAssignments,
    upcomingExams,
    tasks,
    courses,
    skills,
    projects,
    recommendations,
    notifications,
    activities,
    charts: {
      weeklyProductivity,
      studyTrend: studyTrend.map((row) => ({ label: row.week_start, hours: Number(row.hours || 0) })),
      skillDevelopment: skillChart.map((row) => ({ name: row.category, value: Number(row.average || 0), total: row.total })),
      projectProgress: projects.map((project) => ({ name: project.title, value: Number(project.progress || 0) })),
      academicActivity: academicActivity.map((row) => ({ month: row.month, total: row.total })),
    },
    aiConfigured: aiConfigured(),
  };
}
