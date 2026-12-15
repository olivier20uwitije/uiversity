import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/environment.js';
import { query, queryOne, transaction } from '../../config/database.js';
import { ApiError, badRequest, conflict, notFound, unauthorized } from '../../utils/ApiError.js';
import { ROLES } from '../../utils/constants.js';
import { createNotification } from '../../services/notificationService.js';

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export const signToken = (user) => jwt.sign({ id: user.id, role: user.role }, env.jwtSecret, {
  expiresIn: env.jwtExpiresIn,
});

export const getPublicUser = (user) => ({
  id: user.id,
  fullName: user.full_name,
  email: user.email,
  role: user.role,
  universityId: user.university_id,
  facultyId: user.faculty_id,
  departmentId: user.department_id,
  degreeProgram: user.degree_program,
  academicYear: user.academic_year,
  studentId: user.student_id,
  careerInterest: user.career_interest,
  avatarUrl: user.avatar_url,
  bio: user.bio,
  phone: user.phone,
  isActive: Boolean(user.is_active),
  lastLoginAt: user.last_login_at,
  createdAt: user.created_at,
});

export const validateAcademicRefs = async ({ universityId, facultyId, departmentId }) => {
  if (universityId) {
    const university = await queryOne('SELECT id FROM universities WHERE id = ?', [universityId]);
    if (!university) throw badRequest('Selected university does not exist');
  }
  if (facultyId) {
    const faculty = await queryOne('SELECT id, university_id FROM faculties WHERE id = ?', [facultyId]);
    if (!faculty) throw badRequest('Selected faculty does not exist');
    if (universityId && faculty.university_id !== universityId) {
      throw badRequest('Selected faculty does not belong to the selected university');
    }
  }
  if (departmentId) {
    const department = await queryOne('SELECT id, faculty_id FROM departments WHERE id = ?', [departmentId]);
    if (!department) throw badRequest('Selected department does not exist');
    if (facultyId && department.faculty_id !== facultyId) {
      throw badRequest('Selected department does not belong to the selected faculty');
    }
  }
};

export async function register(payload) {
  const role = payload.role || ROLES.STUDENT;
  if (![ROLES.STUDENT, ROLES.MENTOR].includes(role)) {
    throw new ApiError(403, 'This role cannot be self-registered');
  }

  const email = String(payload.email).toLowerCase().trim();
  const existing = await queryOne('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) throw conflict('An account with this email already exists');

  await validateAcademicRefs({
    universityId: payload.universityId,
    facultyId: payload.facultyId,
    departmentId: payload.departmentId,
  });

  const passwordHash = await bcrypt.hash(payload.password, 10);

  const userId = await transaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO users (full_name, email, password_hash, role, university_id, faculty_id, department_id,
        degree_program, academic_year, student_id, career_interest)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.fullName.trim(),
        email,
        passwordHash,
        role,
        payload.universityId || null,
        payload.facultyId || null,
        payload.departmentId || null,
        payload.degreeProgram || null,
        payload.academicYear || null,
        payload.studentId || null,
        payload.careerInterest || null,
      ],
    );
    await connection.execute('INSERT INTO user_settings (user_id) VALUES (?)', [result.insertId]);
    return result.insertId;
  });

  await createNotification(userId, {
    type: 'system',
    title: 'Welcome to UNI360',
    body: 'Complete your profile, set goals and explore the tools available to you.',
    link: '/settings',
  });

  const user = await queryOne('SELECT * FROM users WHERE id = ?', [userId]);
  return { user: getPublicUser(user), token: signToken(user) };
}

export async function login(email, password) {
  const user = await queryOne('SELECT * FROM users WHERE email = ?', [String(email).toLowerCase().trim()]);
  if (!user || !user.is_active) {
    throw unauthorized('Invalid email or password');
  }

  const matches = await bcrypt.compare(password, user.password_hash);
  if (!matches) throw unauthorized('Invalid email or password');

  await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);
  return { user: getPublicUser(user), token: signToken(user) };
}

export async function requestPasswordReset(email) {
  const user = await queryOne('SELECT id, email FROM users WHERE email = ?', [String(email).toLowerCase().trim()]);
  if (!user) {
    return { message: 'If the email exists, reset instructions have been prepared.' };
  }

  const token = crypto.randomBytes(32).toString('hex');
  await transaction(async (connection) => {
    await connection.execute('UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL', [user.id]);
    await connection.execute(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))',
      [user.id, hashToken(token)],
    );
  });

  const response = {
    message: 'If the email exists, reset instructions have been prepared.',
  };
  if (env.nodeEnv !== 'production') {
    response.devToken = token;
    response.note = 'No email provider is configured. Use devToken with POST /api/auth/reset-password/:token.';
  }
  return response;
}

export async function resetPassword(token, password) {
  const record = await queryOne(
    `SELECT id, user_id FROM password_reset_tokens
     WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()
     ORDER BY id DESC LIMIT 1`,
    [hashToken(token)],
  );
  if (!record) throw badRequest('This reset link is invalid or has expired');

  const passwordHash = await bcrypt.hash(password, 10);
  await transaction(async (connection) => {
    await connection.execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, record.user_id]);
    await connection.execute('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?', [record.id]);
  });

  return { message: 'Password updated. You can now sign in.' };
}

export async function getMe(userId) {
  const user = await queryOne('SELECT * FROM users WHERE id = ?', [userId]);
  if (!user) throw notFound('Account not found');
  return getPublicUser(user);
}
