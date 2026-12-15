import { asyncHandler } from '../../utils/asyncHandler.js';
import { success } from '../../utils/response.js';
import * as service from './service.js';

export const overview = asyncHandler(async (req, res) => success(res, await service.overview(req.user)));
export const listUsers = asyncHandler(async (req, res) => {
  const { items, total, pagination } = await service.listUsers(req.user, req.query);
  return res.status(200).json({ success: true, data: items, pagination: { ...pagination, total } });
});
export const createUser = asyncHandler(async (req, res) => success(res, await service.createUser(req.body), 'User created', 201));
export const getUser = asyncHandler(async (req, res) => success(res, await service.getUser(req.params.id)));
export const updateUser = asyncHandler(async (req, res) => success(res, await service.updateUser(req.params.id, req.user, req.body), 'User updated'));
export const deleteUser = asyncHandler(async (req, res) => success(res, await service.deleteUser(req.params.id, req.user), 'User deleted'));

export const listUniversities = asyncHandler(async (req, res) => success(res, await service.listUniversities()));
export const saveUniversity = asyncHandler(async (req, res) => success(res, await service.saveUniversity(req.params.id, req.body), 'University saved'));
export const deleteUniversity = asyncHandler(async (req, res) => success(res, await service.deleteUniversity(req.params.id), 'University deleted'));

export const listFaculties = asyncHandler(async (req, res) => success(res, await service.listFaculties(req.query.universityId)));
export const saveFaculty = asyncHandler(async (req, res) => success(res, await service.saveFaculty(req.params.id, req.body), 'Faculty saved'));
export const deleteFaculty = asyncHandler(async (req, res) => success(res, await service.deleteFaculty(req.params.id), 'Faculty deleted'));

export const listDepartments = asyncHandler(async (req, res) => success(res, await service.listDepartments(req.query.facultyId)));
export const saveDepartment = asyncHandler(async (req, res) => success(res, await service.saveDepartment(req.params.id, req.body), 'Department saved'));
export const deleteDepartment = asyncHandler(async (req, res) => success(res, await service.deleteDepartment(req.params.id), 'Department deleted'));

export const listSettings = asyncHandler(async (req, res) => success(res, await service.listSettings()));
export const saveSetting = asyncHandler(async (req, res) => success(res, await service.saveSetting(req.params.key, req.body.value), 'Setting saved'));
