import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireAdmin } from '../../middleware/authorize.js';
import * as controller from './controller.js';
import {
  listAnnouncementsValidation,
  announcementIdValidation,
  createAnnouncementValidation,
  updateAnnouncementValidation,
} from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/', listAnnouncementsValidation, controller.listAnnouncements);
router.get('/:id', announcementIdValidation, controller.getAnnouncement);
router.post('/', requireAdmin, createAnnouncementValidation, controller.createAnnouncement);
router.put('/:id', requireAdmin, updateAnnouncementValidation, controller.updateAnnouncement);
router.delete('/:id', requireAdmin, announcementIdValidation, controller.deleteAnnouncement);
router.post('/:id/read', announcementIdValidation, controller.markRead);

export default router;
