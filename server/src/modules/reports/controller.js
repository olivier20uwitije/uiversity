import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import { storedFilePath } from '../../middleware/upload.js';
import * as service from './service.js';

export const listMyReports = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listMyReports(req.user, req.query);
  return paginated(res, items, pagination);
});

export const getMyReport = asyncHandler(async (req, res) => success(res, await service.getMyReport(req.user, req.params.id)));

export const createReport = asyncHandler(async (req, res) => {
  const filePath = storedFilePath(req.file);
  const result = await service.createReport(req.user, req.body, filePath);
  return success(res, result, 'Report submitted', 201);
});

export const listAdminReports = asyncHandler(async (req, res) => {
  const { items, pagination, stats } = await service.listAdminReports(req.user, req.query);
  return success(res, { items, pagination, stats });
});

export const getAdminReport = asyncHandler(async (req, res) => success(res, await service.getAdminReport(req.user, req.params.id)));

export const updateAdminReport = asyncHandler(async (req, res) => {
  const result = await service.updateAdminReport(req.user, req.params.id, req.body);
  return success(res, result, 'Report updated');
});

export const analytics = asyncHandler(async (req, res) => success(res, await service.analytics(req.user)));
