import { asyncHandler } from '../../utils/asyncHandler.js';
import { success } from '../../utils/response.js';
import * as service from './service.js';

export const getDashboard = asyncHandler(async (req, res) => {
  return success(res, await service.getDashboard(req.user.id));
});
