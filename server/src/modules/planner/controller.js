import { asyncHandler } from '../../utils/asyncHandler.js';
import { success, paginated } from '../../utils/response.js';
import * as service from './service.js';

export const overview = asyncHandler(async (req, res) => success(res, await service.getOverview(req.user.id)));

export const calendar = asyncHandler(async (req, res) => success(res, await service.getCalendar(req.user.id, req.query)));

export const listTimetable = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listTimetable(req.user.id, req.query);
  return paginated(res, items, pagination);
});

export const createTimetable = asyncHandler(async (req, res) => {
  const result = await service.createTimetableEvent(req.user.id, req.body);
  return success(res, result, 'Timetable event created', 201);
});

export const updateTimetable = asyncHandler(async (req, res) => {
  const result = await service.updateTimetableEvent(req.user.id, req.params.id, req.body);
  return success(res, result, 'Timetable event updated');
});

export const deleteTimetable = asyncHandler(async (req, res) => {
  const result = await service.deleteTimetableEvent(req.user.id, req.params.id);
  return success(res, result, 'Timetable event deleted');
});

export const listStudySessions = asyncHandler(async (req, res) => {
  const { items, pagination } = await service.listStudySessions(req.user.id, req.query);
  return paginated(res, items, pagination);
});

export const createStudySession = asyncHandler(async (req, res) => {
  const result = await service.createStudySession(req.user.id, req.body);
  return success(res, result, 'Study session recorded', 201);
});

export const updateStudySession = asyncHandler(async (req, res) => {
  const result = await service.updateStudySession(req.user.id, req.params.id, req.body);
  return success(res, result, 'Study session updated');
});

export const deleteStudySession = asyncHandler(async (req, res) => {
  const result = await service.deleteStudySession(req.user.id, req.params.id);
  return success(res, result, 'Study session deleted');
});

export const stats = asyncHandler(async (req, res) => success(res, await service.getStats(req.user.id)));
