import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import { storedFilePath, uploadMaterial, uploadSingle } from '../../middleware/upload.js';
import * as service from './service.js';

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listCourses(req.user, req.query);
  return paginated(res, items, pagination);
});

export const details = asyncHandler(async (req, res) => success(res, await service.getCourse(req.user, req.params.id)));

export const create = asyncHandler(async (req, res) => {
  const result = await service.createCourse(req.user, req.body);
  return success(res, result, 'Course created', 201);
});

export const update = asyncHandler(async (req, res) => {
  const result = await service.updateCourse(req.user, req.params.id, req.body);
  return success(res, result, 'Course updated');
});

export const remove = asyncHandler(async (req, res) => {
  const result = await service.deleteCourse(req.user, req.params.id);
  return success(res, result, 'Course deleted');
});

export const enroll = asyncHandler(async (req, res) => {
  const result = await service.enroll(req.user, req.params.id);
  return success(res, result, 'Enrolled successfully');
});

export const updateProgress = asyncHandler(async (req, res) => {
  const result = await service.updateProgress(req.user, req.params.id, req.body.progress);
  return success(res, result, 'Progress updated');
});

export const listMaterials = asyncHandler(async (req, res) => success(res, await service.listMaterials(req.params.id)));

export const materialUpload = uploadSingle(uploadMaterial);

export const createMaterial = asyncHandler(async (req, res) => {
  const result = await service.createMaterial(req.user, req.params.id, req.body, storedFilePath(req.file));
  return success(res, result, 'Material added', 201);
});

export const deleteMaterial = asyncHandler(async (req, res) => {
  const result = await service.deleteMaterial(req.user, req.params.materialId);
  return success(res, result, 'Material deleted');
});

export const bookmark = asyncHandler(async (req, res) => {
  const result = await service.setCourseBookmark(req.user, req.params.id, true);
  return success(res, result, 'Course bookmarked');
});

export const unbookmark = asyncHandler(async (req, res) => {
  const result = await service.setCourseBookmark(req.user, req.params.id, false);
  return success(res, result, 'Bookmark removed');
});

export const listAssignments = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listAssignments(req.user, req.query);
  return paginated(res, items, pagination);
});

export const assignmentDetails = asyncHandler(async (req, res) => success(res, await service.getAssignment(req.user, req.params.id)));

export const createAssignment = asyncHandler(async (req, res) => {
  const result = await service.createAssignment(req.user, req.body);
  return success(res, result, 'Assignment created', 201);
});

export const updateAssignment = asyncHandler(async (req, res) => {
  const result = await service.updateAssignment(req.user, req.params.id, req.body);
  return success(res, result, 'Assignment updated');
});

export const deleteAssignment = asyncHandler(async (req, res) => {
  const result = await service.deleteAssignment(req.user, req.params.id);
  return success(res, result, 'Assignment deleted');
});

export const submitAssignment = asyncHandler(async (req, res) => {
  const result = await service.submitAssignment(req.user, req.params.id, req.body.content);
  return success(res, result, 'Assignment submitted');
});

export const getSubmission = asyncHandler(async (req, res) => success(res, await service.getSubmission(req.user, req.params.id)));

export const listExams = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listExams(req.user, req.query);
  return paginated(res, items, pagination);
});

export const createExam = asyncHandler(async (req, res) => {
  const result = await service.createExam(req.user, req.body);
  return success(res, result, 'Exam created', 201);
});

export const updateExam = asyncHandler(async (req, res) => {
  const result = await service.updateExam(req.user, req.params.id, req.body);
  return success(res, result, 'Exam updated');
});

export const deleteExam = asyncHandler(async (req, res) => {
  const result = await service.deleteExam(req.user, req.params.id);
  return success(res, result, 'Exam deleted');
});
