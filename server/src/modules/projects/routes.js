import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as controller from './controller.js';
import {
  idValidation,
  listProjectsValidation,
  createProjectValidation,
  updateProjectValidation,
  inviteValidation,
  invitationIdValidation,
  createTaskValidation,
  updateTaskValidation,
  taskIdValidation,
  createMilestoneValidation,
  updateMilestoneValidation,
  milestoneIdValidation,
  createDocumentValidation,
  documentIdValidation,
} from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/invitations', controller.listInvitations);
router.post('/invitations/:id/accept', invitationIdValidation, controller.acceptInvitation);
router.post('/invitations/:id/decline', invitationIdValidation, controller.declineInvitation);

router.get('/', listProjectsValidation, controller.list);
router.post('/', createProjectValidation, controller.create);
router.get('/:id', idValidation, controller.details);
router.put('/:id', updateProjectValidation, controller.update);
router.delete('/:id', idValidation, controller.remove);
router.post('/:id/join', idValidation, controller.join);
router.post('/:id/invite', inviteValidation, controller.invite);

router.get('/:id/tasks', idValidation, controller.listTasks);
router.post('/:id/tasks', createTaskValidation, controller.createTask);
router.put('/tasks/:taskId', updateTaskValidation, controller.updateTask);
router.delete('/tasks/:taskId', taskIdValidation, controller.deleteTask);

router.get('/:id/milestones', idValidation, controller.listMilestones);
router.post('/:id/milestones', createMilestoneValidation, controller.createMilestone);
router.put('/milestones/:milestoneId', updateMilestoneValidation, controller.updateMilestone);
router.delete('/milestones/:milestoneId', milestoneIdValidation, controller.deleteMilestone);

router.get('/:id/documents', idValidation, controller.listDocuments);
router.post('/:id/documents', controller.documentUpload, createDocumentValidation, controller.createDocument);
router.delete('/documents/:documentId', documentIdValidation, controller.deleteDocument);

router.put('/:id/progress', idValidation, controller.updateProgress);

export default router;
