import { validationResult } from 'express-validator';
import { badRequest } from '../utils/ApiError.js';

export const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }
  const details = errors.array().map((error) => ({
    field: error.path || error.param,
    message: error.msg,
  }));
  return next(badRequest('Please correct the highlighted fields', details));
};
