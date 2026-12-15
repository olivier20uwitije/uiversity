import { asyncHandler } from '../../utils/asyncHandler.js';
import { success } from '../../utils/response.js';
import * as service from './service.js';
import { storedFilePath, uploadAvatar, uploadSingle } from '../../middleware/upload.js';

export const academic = asyncHandler(async (req, res) => success(res, await service.getAcademicStructure()));
export const profile = asyncHandler(async (req, res) => success(res, await service.getProfile(req.user.id)));
export const updateProfile = asyncHandler(async (req, res) => {
  const result = await service.updateProfile(req.user.id, req.body);
  return success(res, result, 'Profile updated');
});
export const avatar = asyncHandler(async (req, res) => {
  const result = await service.updateAvatar(req.user.id, storedFilePath(req.file));
  return success(res, result, 'Avatar uploaded');
});
export const settings = asyncHandler(async (req, res) => success(res, await service.getSettings(req.user.id)));
export const updateSettings = asyncHandler(async (req, res) => {
  const result = await service.updateSettings(req.user.id, req.body);
  return success(res, result, 'Settings saved');
});
export const changePassword = asyncHandler(async (req, res) => {
  const result = await service.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
  return success(res, result, result.message);
});
export const directory = asyncHandler(async (req, res) => success(res, await service.searchDirectory(req.user.id, req.query.search)));
export const avatarUpload = uploadSingle(uploadAvatar);
