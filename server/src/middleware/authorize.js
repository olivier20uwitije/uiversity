import { ADMIN_ROLES, STAFF_ROLES } from '../utils/constants.js';
import { forbidden, unauthorized } from '../utils/ApiError.js';

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(unauthorized());
  }
  if (roles.length && !roles.includes(req.user.role)) {
    return next(forbidden());
  }
  return next();
};

export const requireAdmin = authorize(...ADMIN_ROLES);
export const requireStaff = authorize(...STAFF_ROLES);
export const isAdmin = (user) => Boolean(user && ADMIN_ROLES.includes(user.role));
export const isStaff = (user) => Boolean(user && STAFF_ROLES.includes(user.role));
