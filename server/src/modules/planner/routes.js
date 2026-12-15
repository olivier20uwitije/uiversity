import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as controller from './controller.js';
import {
  idValidation,
  calendarValidation,
  createTimetableValidation,
  updateTimetableValidation,
  createStudySessionValidation,
  updateStudySessionValidation,
} from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/overview', controller.overview);
router.get('/calendar', calendarValidation, controller.calendar);

router.get('/timetable', controller.listTimetable);
router.post('/timetable', createTimetableValidation, controller.createTimetable);
router.put('/timetable/:id', updateTimetableValidation, controller.updateTimetable);
router.delete('/timetable/:id', idValidation, controller.deleteTimetable);

router.get('/study-sessions', controller.listStudySessions);
router.post('/study-sessions', createStudySessionValidation, controller.createStudySession);
router.put('/study-sessions/:id', updateStudySessionValidation, controller.updateStudySession);
router.delete('/study-sessions/:id', idValidation, controller.deleteStudySession);

router.get('/stats', controller.stats);

export default router;
