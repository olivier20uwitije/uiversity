import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import { storedFilePath, uploadProjectDocument, uploadSingle } from '../../middleware/upload.js';
import * as service from './service.js';

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listProjects(req.user, req.query);
  return paginated(res, items, pagination);
});

export const details = asyncHandler(async (req, res) => success(res, await service.getProjectDetails(req.user, req.params.id)));

export const create = asyncHandler(async (req, res) => {
  const result = await service.createProject(req.user, req.body);
  return success(res, result, 'Project created', 201);
});

export const update = asyncHandler(async (req, res) => {
  const result = await service.updateProject(req.user, req.params.id, req.body);
  return success(res, result, 'Project updated');
});

export const remove = asyncHandler(async (req, res) => {
  const result = await service.deleteProject(req.user, req.params.id);
  return success(res, result, 'Project deleted');
});

export const join = asyncHandler(async (req, res) => {
  const result = await service.joinProject(req.user, req.params.id);
  return success(res, result, 'Joined project');
});

export const invite = asyncHandler(async (req, res) => {
  const result = await service.inviteUser(req.user, req.params.id, req.body.inviteeId);
  return success(res, result, 'Invitation sent', 201);
});

export const listInvitations = asyncHandler(async (req, res) => success(res, await service.listInvitations(req.user.id)));

export const acceptInvitation = asyncHandler(async (req, res) => {
  const result = await service.respondInvitation(req.user.id, req.params.id, true);
  return success(res, result, 'Invitation accepted');
});

export const declineInvitation = asyncHandler(async (req, res) => {
  const result = await service.respondInvitation(req.user.id, req.params.id, false);
  return success(res, result, 'Invitation declined');
});

export const listTasks = asyncHandler(async (req, res) => success(res, await service.listTasks(req.user, req.params.id)));

export const createTask = asyncHandler(async (req, res) => {
  const result = await service.createTask(req.user, req.params.id, req.body);
  return success(res, result, 'Task created', 201);
});

export const updateTask = asyncHandler(async (req, res) => {
  const result = await service.updateTask(req.user, req.params.taskId, req.body);
  return success(res, result, 'Task updated');
});

export const deleteTask = asyncHandler(async (req, res) => {
  const result = await service.deleteTask(req.user, req.params.taskId);
  return success(res, result, 'Task deleted');
});

export const listMilestones = asyncHandler(async (req, res) => success(res, await service.listMilestones(req.user, req.params.id)));

export const createMilestone = asyncHandler(async (req, res) => {
  const result = await service.createMilestone(req.user, req.params.id, req.body);
  return success(res, result, 'Milestone created', 201);
});

export const updateMilestone = asyncHandler(async (req, res) => {
  const result = await service.updateMilestone(req.user, req.params.milestoneId, req.body);
  return success(res, result, 'Milestone updated');
});

export const deleteMilestone = asyncHandler(async (req, res) => {
  const result = await service.deleteMilestone(req.user, req.params.milestoneId);
  return success(res, result, 'Milestone deleted');
});

export const documentUpload = uploadSingle(uploadProjectDocument);

export const listDocuments = asyncHandler(async (req, res) => success(res, await service.listDocuments(req.user, req.params.id)));

export const createDocument = asyncHandler(async (req, res) => {
  const result = await service.createDocument(req.user, req.params.id, req.body, storedFilePath(req.file));
  return success(res, result, 'Document added', 201);
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const result = await service.deleteDocument(req.user, req.params.documentId);
  return success(res, result, 'Document deleted');
});

export const updateProgress = asyncHandler(async (req, res) => {
  const result = await service.updateProgress(req.user, req.params.id);
  return success(res, result, 'Progress updated');
});
