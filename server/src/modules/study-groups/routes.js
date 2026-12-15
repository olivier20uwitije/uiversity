import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as controller from './controller.js';
import {
  idValidation,
  listGroupsValidation,
  createGroupValidation,
  updateGroupValidation,
  inviteValidation,
  invitationIdValidation,
  createPostValidation,
} from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/invitations', controller.listInvitations);
router.post('/invitations/:id/accept', invitationIdValidation, controller.acceptInvitation);
router.post('/invitations/:id/decline', invitationIdValidation, controller.declineInvitation);

router.get('/', listGroupsValidation, controller.list);
router.post('/', createGroupValidation, controller.create);
router.get('/:id', idValidation, controller.details);
router.put('/:id', updateGroupValidation, controller.update);
router.delete('/:id', idValidation, controller.remove);
router.post('/:id/join', idValidation, controller.join);
router.post('/:id/invite', inviteValidation, controller.invite);
router.get('/:id/posts', idValidation, controller.listPosts);
router.post('/:id/posts', createPostValidation, controller.createPost);

export default router;
