import { asyncHandler } from '../../utils/asyncHandler.js';
import { success } from '../../utils/response.js';
import * as authService from './service.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  return success(res, result, 'Account created successfully', 201);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body.email, req.body.password);
  return success(res, result, 'Welcome back');
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  return success(res, { user });
});

export const logout = asyncHandler(async (req, res) => {
  return success(res, null, 'Signed out successfully');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body.email);
  return success(res, result, result.message);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.params.token, req.body.password);
  return success(res, result, result.message);
});
