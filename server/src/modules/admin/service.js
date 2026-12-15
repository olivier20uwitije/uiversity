import bcrypt from 'bcryptjs';
import { query, queryOne } from '../../config/database.js';
import { badRequest, conflict, forbidden, notFound } from '../../utils/ApiError.js';
import { getPagination } from '../../utils/response.js';
import { ADMIN_ROLES, ROLES, sanitizeSearch } from '../../utils/constants.js';

const userScope = (user) => (user.role === ROLES.PLATFORM_ADMIN
  ? { clause: '', params: [] }
  : { clause: ' AND u.university_id = ?', params: [user.universityId || 0] });

export async function overview(user) {
  const scope = userScope(user);
  const rows = await query(
    `SELECT
      (SELECT COUNT(*) FROM users u WHERE 1 = 1 ${scope.clause}) AS totalUsers,
      (SELECT COUNT(*) FROM users u WHERE u.is_active = 1 ${scope.clause}) AS activeUsers,
      (SELECT COUNT(*) FROM users u WHERE u.role = 'student' ${scope.clause}) AS totalStudents,
      (SELECT COUNT(*) FROM courses c WHERE 1 = 1 ${user.role === ROLES.PLATFORM_ADMIN ? '' : ' AND c.university_id = ?'}) AS totalCourses,
      (SELECT COUNT(*) FROM projects p WHERE p.status NOT IN ('archived', 'completed')) AS activeProjects,
      (SELECT COUNT(*) FROM opportunities) AS totalOpportunities,
      (SELECT COUNT(*) FROM issue_reports r WHERE 1 = 1 ${user.role === ROLES.PLATFORM_ADMIN ? '' : ' AND r.university_id = ?'}) AS totalReports,
      (SELECT COUNT(*) FROM announcements) AS totalAnnouncements,
      (SELECT COUNT(*) FROM mentorship_requests mr WHERE mr.status = 'pending') AS pendingMentorship,
      (SELECT COUNT(*) FROM group_invitations gi WHERE gi.status = 'pending') AS pendingInvitations`,
    [
      ...scope.params,
      ...scope.params,
      ...scope.params,
      ...(user.role === ROLES.PLATFORM_ADMIN ? [] : [user.universityId || 0]),
      ...(user.role === ROLES.PLATFORM_ADMIN ? [] : [user.universityId || 0]),
    ],
  );

  const roleParams = user.role === ROLES.PLATFORM_ADMIN ? [] : [user.universityId || 0];
  const [roles, activity, recentUsers, recentReports, topCategories] = await Promise.all([
    query(`SELECT u.role AS role, COUNT(*) AS count FROM users u WHERE 1 = 1 ${scope.clause} GROUP BY u.role ORDER BY count DESC`, scope.params),
    query('SELECT DATE_FORMAT(created_at, \'%Y-%m\') AS month, COUNT(*) AS count FROM users WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH) GROUP BY month ORDER BY month'),
    query(`SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.created_at
      FROM users u WHERE 1 = 1 ${scope.clause} ORDER BY u.created_at DESC LIMIT 6`, scope.params),
    query(`SELECT r.id, r.title, r.category, r.status, r.created_at, u.full_name AS reporter
      FROM issue_reports r LEFT JOIN users u ON u.id = r.user_id
      ${user.role === ROLES.PLATFORM_ADMIN ? '' : 'WHERE r.university_id = ?'}
      ORDER BY r.created_at DESC LIMIT 6`, roleParams),
    query(`SELECT category, COUNT(*) AS count FROM issue_reports
      ${user.role === ROLES.PLATFORM_ADMIN ? '' : 'WHERE university_id = ?'}
      GROUP BY category ORDER BY count DESC LIMIT 8`, roleParams),
  ]);

  return {
    stats: rows[0],
    roles,
    activity,
    recentUsers,
    recentReports,
    topCategories,
  };
}

export async function listUsers(user, queryParams = {}) {
  const pagination = getPagination(queryParams);
  const scope = userScope(user);
  const conditions = [`1 = 1 ${scope.clause}`];
  const params = [...scope.params];

  if (queryParams.search) {
    conditions.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.student_id LIKE ?)');
    const search = sanitizeSearch(queryParams.search);
    params.push(search, search, search);
  }
  if (queryParams.role) {
    conditions.push('u.role = ?');
    params.push(queryParams.role);
  }
  if (queryParams.isActive !== undefined && queryParams.isActive !== '') {
    conditions.push('u.is_active = ?');
    params.push(queryParams.isActive === 'true' || queryParams.isActive === '1' ? 1 : 0);
  }

  const where = conditions.join(' AND ');
  const [items, countRows] = await Promise.all([
    query(
      `SELECT u.id, u.full_name, u.email, u.role, u.university_id, u.faculty_id, u.department_id,
        u.student_id, u.academic_year, u.is_active, u.last_login_at, u.created_at,
        univ.name AS university_name, fac.name AS faculty_name, dep.name AS department_name
      FROM users u
      LEFT JOIN universities univ ON univ.id = u.university_id
      LEFT JOIN faculties fac ON fac.id = u.faculty_id
      LEFT JOIN departments dep ON dep.id = u.department_id
      WHERE ${where} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
      [...params, pagination.limit, pagination.offset],
    ),
    query(`SELECT COUNT(*) AS total FROM users u WHERE ${where}`, params),
  ]);

  return { items, total: countRows[0].total, pagination };
}

export async function createUser(payload) {
  const email = String(payload.email).toLowerCase().trim();
  const existing = await queryOne('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) throw conflict('An account with this email already exists');
  if (payload.role === ROLES.PLATFORM_ADMIN) throw forbidden('Platform administrator accounts cannot be created here');

  const passwordHash = await bcrypt.hash(payload.password, 10);
  const result = await query(
    `INSERT INTO users (full_name, email, password_hash, role, university_id, faculty_id, department_id,
      academic_year, student_id, career_interest)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [payload.fullName.trim(), email, passwordHash, payload.role, payload.universityId || null,
      payload.facultyId || null, payload.departmentId || null, payload.academicYear || null,
      payload.studentId || null, payload.careerInterest || null],
  );
  await query('INSERT INTO user_settings (user_id) VALUES (?)', [result.insertId]);
  return getUser(result.insertId);
}

export async function getUser(id) {
  const user = await queryOne(
    `SELECT u.id, u.full_name, u.email, u.role, u.university_id, u.faculty_id, u.department_id,
      u.student_id, u.academic_year, u.is_active, u.created_at
      FROM users u WHERE u.id = ?`,
    [id],
  );
  if (!user) throw notFound('User not found');
  return user;
}

export async function updateUser(id, actor, payload) {
  const user = await getUser(id);
  if (actor.id === Number(id) && payload.isActive === false) {
    throw badRequest('You cannot deactivate your own account');
  }
  if (payload.role === ROLES.PLATFORM_ADMIN && actor.role !== ROLES.PLATFORM_ADMIN) {
    throw forbidden('Only platform administrators can assign that role');
  }
  const fields = [];
  const params = [];
  const map = {
    fullName: 'full_name',
    role: 'role',
    universityId: 'university_id',
    facultyId: 'faculty_id',
    departmentId: 'department_id',
    academicYear: 'academic_year',
    studentId: 'student_id',
  };
  Object.entries(map).forEach(([key, column]) => {
    if (payload[key] !== undefined) {
      fields.push(`${column} = ?`);
      params.push(payload[key]);
    }
  });
  if (payload.isActive !== undefined) {
    fields.push('is_active = ?');
    params.push(payload.isActive ? 1 : 0);
  }
  if (!fields.length) return user;
  await query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, [...params, id]);
  return getUser(id);
}

export async function deleteUser(id, actor) {
  if (actor.id === Number(id)) throw badRequest('You cannot delete your own account');
  const user = await getUser(id);
  if (ADMIN_ROLES.includes(user.role) && actor.role !== ROLES.PLATFORM_ADMIN) {
    throw forbidden('Only a platform administrator can remove administrators');
  }
  await query('DELETE FROM users WHERE id = ?', [id]);
  return { id: Number(id) };
}

export async function listUniversities() {
  return query(
    `SELECT u.*, (SELECT COUNT(*) FROM faculties f WHERE f.university_id = u.id) AS faculty_count,
      (SELECT COUNT(*) FROM users us WHERE us.university_id = u.id) AS user_count
      FROM universities u ORDER BY u.name`,
  );
}

export async function saveUniversity(id, payload) {
  if (id) {
    await query('UPDATE universities SET name = ?, short_name = ?, country = ?, city = ? WHERE id = ?',
      [payload.name, payload.shortName, payload.country || 'Rwanda', payload.city || null, id]);
    return queryOne('SELECT * FROM universities WHERE id = ?', [id]);
  }
  const result = await query(
    'INSERT INTO universities (name, short_name, country, city) VALUES (?, ?, ?, ?)',
    [payload.name, payload.shortName, payload.country || 'Rwanda', payload.city || null],
  );
  return queryOne('SELECT * FROM universities WHERE id = ?', [result.insertId]);
}

export async function deleteUniversity(id) {
  await query('DELETE FROM universities WHERE id = ?', [id]);
  return { id: Number(id) };
}

export async function listFaculties(universityId) {
  return query(
    `SELECT f.*, u.name AS university_name,
      (SELECT COUNT(*) FROM departments d WHERE d.faculty_id = f.id) AS department_count
      FROM faculties f JOIN universities u ON u.id = f.university_id
      ${universityId ? 'WHERE f.university_id = ?' : ''} ORDER BY f.name`,
    universityId ? [universityId] : [],
  );
}

export async function saveFaculty(id, payload) {
  if (id) {
    await query('UPDATE faculties SET university_id = ?, name = ?, code = ? WHERE id = ?',
      [payload.universityId, payload.name, payload.code, id]);
    return queryOne('SELECT * FROM faculties WHERE id = ?', [id]);
  }
  const result = await query('INSERT INTO faculties (university_id, name, code) VALUES (?, ?, ?)',
    [payload.universityId, payload.name, payload.code]);
  return queryOne('SELECT * FROM faculties WHERE id = ?', [result.insertId]);
}

export async function deleteFaculty(id) {
  await query('DELETE FROM faculties WHERE id = ?', [id]);
  return { id: Number(id) };
}

export async function listDepartments(facultyId) {
  return query(
    `SELECT d.*, f.name AS faculty_name
      FROM departments d JOIN faculties f ON f.id = d.faculty_id
      ${facultyId ? 'WHERE d.faculty_id = ?' : ''} ORDER BY d.name`,
    facultyId ? [facultyId] : [],
  );
}

export async function saveDepartment(id, payload) {
  if (id) {
    await query('UPDATE departments SET faculty_id = ?, name = ?, code = ? WHERE id = ?',
      [payload.facultyId, payload.name, payload.code, id]);
    return queryOne('SELECT * FROM departments WHERE id = ?', [id]);
  }
  const result = await query('INSERT INTO departments (faculty_id, name, code) VALUES (?, ?, ?)',
    [payload.facultyId, payload.name, payload.code]);
  return queryOne('SELECT * FROM departments WHERE id = ?', [result.insertId]);
}

export async function deleteDepartment(id) {
  await query('DELETE FROM departments WHERE id = ?', [id]);
  return { id: Number(id) };
}

export async function listSettings() {
  return query('SELECT setting_key, setting_value, updated_at FROM platform_settings ORDER BY setting_key');
}

export async function saveSetting(key, value) {
  await query(
    `INSERT INTO platform_settings (setting_key, setting_value) VALUES (?, ?)
      ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [key, value === undefined || value === null ? null : String(value)],
  );
  return queryOne('SELECT setting_key, setting_value, updated_at FROM platform_settings WHERE setting_key = ?', [key]);
}
