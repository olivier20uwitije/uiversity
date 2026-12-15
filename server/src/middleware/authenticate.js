import jwt from 'jsonwebtoken';
import { env } from '../config/environment.js';
import { queryOne } from '../config/database.js';
import { ApiError, unauthorized } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token) {
    throw unauthorized('Please sign in to continue');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (error) {
    throw unauthorized('Your session has expired. Please sign in again.');
  }

  const user = await queryOne(
    `SELECT id, full_name, email, role, university_id, faculty_id, department_id,
      degree_program, academic_year, student_id, career_interest, avatar_url, bio, phone, is_active
     FROM users WHERE id = ?`,
    [payload.id],
  );

  if (!user || !user.is_active) {
    throw unauthorized('This account is not active');
  }

  req.user = user;
  req.token = token;
  next();
});

export const optionalAuthenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next();
  }
  return authenticate(req, res, next);
});

export const verifyResetToken = (req, res, next) => {
  const token = req.params.token;
  if (!token) {
    throw new ApiError(400, 'Reset token is required');
  }
  next();
};
