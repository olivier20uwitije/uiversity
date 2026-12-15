import bcrypt from 'bcryptjs';
import { query, queryOne } from '../../config/database.js';
import { badRequest, notFound, unauthorized } from '../../utils/ApiError.js';
import { validateAcademicRefs, getPublicUser } from '../auth/service.js';
import { getPagination, buildPagination } from '../../utils/response.js';
import { sanitizeSearch } from '../../utils/constants.js';

export async function getAcademicStructure() {
  const [universities, faculties, departments] = await Promise.all([
    query('SELECT id, name, short_name AS shortName, city, country FROM universities ORDER BY name'),
    query('SELECT id, university_id AS universityId, name, code FROM faculties ORDER BY name'),
    query('SELECT id, faculty_id AS facultyId, name, code FROM departments ORDER BY name'),
  ]);
  return { universities, faculties, departments };
}

export async function getProfile(userId) {
  const [user, settings] = await Promise.all([
    queryOne('SELECT * FROM users WHERE id = ?', [userId]),
    queryOne('SELECT * FROM user_settings WHERE user_id = ?', [userId]),
  ]);
  if (!user) throw notFound('Profile not found');
  return { user: getPublicUser(user), settings: settings || {} };
}

export async function updateProfile(userId, payload) {
  const current = await queryOne('SELECT * FROM users WHERE id = ?', [userId]);
  if (!current) throw notFound('Profile not found');

  await validateAcademicRefs({
    universityId: payload.universityId ?? current.university_id,
    facultyId: payload.facultyId ?? current.faculty_id,
    departmentId: payload.departmentId ?? current.department_id,
  });

  const fields = {
    full_name: payload.fullName ?? current.full_name,
    university_id: payload.universityId ?? current.university_id,
    faculty_id: payload.facultyId ?? current.faculty_id,
    department_id: payload.departmentId ?? current.department_id,
    degree_program: payload.degreeProgram ?? current.degree_program,
    academic_year: payload.academicYear ?? current.academic_year,
    student_id: payload.studentId ?? current.student_id,
    career_interest: payload.careerInterest ?? current.career_interest,
    bio: payload.bio ?? current.bio,
    phone: payload.phone ?? current.phone,
  };

  await query(
    `UPDATE users SET full_name = ?, university_id = ?, faculty_id = ?, department_id = ?,
      degree_program = ?, academic_year = ?, student_id = ?, career_interest = ?, bio = ?, phone = ?
     WHERE id = ?`,
    [
      fields.full_name,
      fields.university_id,
      fields.faculty_id,
      fields.department_id,
      fields.degree_program,
      fields.academic_year,
      fields.student_id,
      fields.career_interest,
      fields.bio,
      fields.phone,
      userId,
    ],
  );

  return getProfile(userId);
}

export async function updateAvatar(userId, filePath) {
  await query('UPDATE users SET avatar_url = ? WHERE id = ?', [filePath, userId]);
  return getProfile(userId);
}

export async function getSettings(userId) {
  await query('INSERT IGNORE INTO user_settings (user_id) VALUES (?)', [userId]);
  return queryOne('SELECT * FROM user_settings WHERE user_id = ?', [userId]);
}

export async function updateSettings(userId, payload) {
  await getSettings(userId);
  const mapping = {
    theme: 'theme',
    emailNotifications: 'email_notifications',
    deadlineReminders: 'deadline_reminders',
    opportunityAlerts: 'opportunity_alerts',
    announcementAlerts: 'announcement_alerts',
    profilePublic: 'profile_public',
    aiDataSharing: 'ai_data_sharing',
    weeklyStudyGoalHours: 'weekly_study_goal_hours',
  };
  const entries = Object.entries(mapping).filter(([key]) => payload[key] !== undefined);
  if (entries.length) {
    const assignments = entries.map(([, column]) => `${column} = ?`).join(', ');
    const values = entries.map(([key, column]) => {
      const value = payload[key];
      return column === 'theme' || column === 'weekly_study_goal_hours' ? value : Number(Boolean(value));
    });
    await query(`UPDATE user_settings SET ${assignments} WHERE user_id = ?`, [...values, userId]);
  }
  return getSettings(userId);
}

export async function changePassword(userId, currentPassword, newPassword) {
  const user = await queryOne('SELECT password_hash FROM users WHERE id = ?', [userId]);
  if (!user) throw notFound('Account not found');
  const matches = await bcrypt.compare(currentPassword, user.password_hash);
  if (!matches) throw unauthorized('Current password is incorrect');
  if (currentPassword === newPassword) throw badRequest('New password must be different');
  const passwordHash = await bcrypt.hash(newPassword, 10);
  await query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId]);
  return { message: 'Password changed successfully' };
}

export async function searchDirectory(userId, search) {
  const pagination = getPagination({ page: 1, limit: 30 });
  const rows = await query(
    `SELECT u.id, u.full_name AS fullName, u.role, u.career_interest AS careerInterest,
      u.avatar_url AS avatarUrl, d.name AS department
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE u.id <> ? AND u.is_active = 1
       AND (u.full_name LIKE ? OR u.career_interest LIKE ?)
     ORDER BY u.full_name LIMIT ?`,
    [userId, sanitizeSearch(search), sanitizeSearch(search), pagination.limit],
  );
  return { users: rows, pagination: buildPagination(rows.length, 1, pagination.limit) };
}
