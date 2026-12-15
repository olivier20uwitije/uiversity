import { asyncHandler } from '../../utils/asyncHandler.js';
import { success } from '../../utils/response.js';
import { storedFilePath, uploadPortfolioFile, uploadSingle } from '../../middleware/upload.js';
import * as service from './service.js';

export const me = asyncHandler(async (req, res) => success(res, await service.getMyPortfolio(req.user.id)));

export const publicPortfolio = asyncHandler(async (req, res) => success(res, await service.getPublicPortfolio(req.params.userId)));

export const listItems = asyncHandler(async (req, res) => success(res, await service.listItems(req.user.id)));

export const itemUpload = uploadSingle(uploadPortfolioFile);

export const createItem = asyncHandler(async (req, res) => {
  const result = await service.createItem(req.user.id, req.body, storedFilePath(req.file));
  return success(res, result, 'Portfolio item added', 201);
});

export const updateItem = asyncHandler(async (req, res) => {
  const result = await service.updateItem(req.user.id, req.params.id, req.body, storedFilePath(req.file));
  return success(res, result, 'Portfolio item updated');
});

export const deleteItem = asyncHandler(async (req, res) => {
  const result = await service.deleteItem(req.user.id, req.params.id);
  return success(res, result, 'Portfolio item deleted');
});

export const updatePrivacy = asyncHandler(async (req, res) => {
  const result = await service.updatePrivacy(req.user.id, req.body.profilePublic);
  return success(res, result, 'Privacy setting saved');
});
