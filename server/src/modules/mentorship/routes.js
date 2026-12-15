import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { ADMIN_ROLES, ROLES } from '../../utils/constants.js';
import * as controller from './controller.js';
import {
  listMentorsValidation,
  mentorIdValidation,
  profileValidation,
  updateProfileValidation,
  listRequestsValidation,
  sendRequestValidation,
  requestIdValidation,
  createSessionValidation,
  sessionIdValidation,
  updateSessionValidation,
  listSessionsValidation,
} from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/mentors', listMentorsValidation, controller.listMentors);
router.get('/mentors/:id', mentorIdValidation, controller.getMentor);

router.post('/profile', authorize(ROLES.MENTOR, ...ADMIN_ROLES), profileValidation, controller.saveProfile);
router.put('/profile', authorize(ROLES.MENTOR, ...ADMIN_ROLES), updateProfileValidation, controller.saveProfile);

router.get('/requests', listRequestsValidation, controller.listRequests);
router.post('/requests/:mentorId', sendRequestValidation, controller.sendRequest);
router.post('/requests/:id/accept', requestIdValidation, controller.acceptRequest);
router.post('/requests/:id/decline', requestIdValidation, controller.declineRequest);
router.post('/requests/:id/complete', requestIdValidation, controller.completeRequest);
router.post('/requests/:id/sessions', createSessionValidation, controller.createSession);

router.get('/sessions', listSessionsValidation, controller.listSessions);
router.put('/sessions/:id', updateSessionValidation, controller.updateSession);
router.delete('/sessions/:id', sessionIdValidation, controller.deleteSession);

export default router;
