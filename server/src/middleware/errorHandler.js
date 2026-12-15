import { env } from '../config/environment.js';
import { ApiError } from '../utils/ApiError.js';
import { databaseErrorMessage } from '../config/database.js';

const mysqlMessage = (error) => {
  if (error.code === 'ER_DUP_ENTRY') {
    return new ApiError(409, 'A record with these details already exists');
  }
  if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_ROW_IS_REFERENCED_2') {
    return new ApiError(400, 'This record is linked to other data and cannot be changed as requested');
  }
  if (error.code === 'ER_TRUNCATED_WRONG_VALUE' || error.code === 'ER_DATA_TOO_LONG') {
    return new ApiError(400, 'One or more values are invalid or too long');
  }
  return null;
};

export function notFoundHandler(req, res, next) {
  next(new ApiError(404, 'The requested endpoint does not exist'));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let normalized = error;
  if (!(error instanceof ApiError)) {
    normalized = mysqlMessage(error) || new ApiError(500, 'Something went wrong. Please try again.');
    if (error.name === 'MulterError') {
      normalized = new ApiError(400, error.message);
    }
    if (error.code === 'ECONNREFUSED' || error.code === 'ER_BAD_DB_ERROR' || error.code === 'ER_ACCESS_DENIED_ERROR') {
      normalized = new ApiError(503, databaseErrorMessage(error));
    }
  }

  if (env.nodeEnv === 'development' && normalized.statusCode >= 500) {
    console.error('[UNI360 error]', error);
  }

  return res.status(normalized.statusCode || 500).json({
    success: false,
    message: normalized.message,
    ...(normalized.details ? { details: normalized.details } : {}),
    ...(env.nodeEnv === 'development' && normalized.statusCode >= 500 ? { error: error.message } : {}),
  });
}
