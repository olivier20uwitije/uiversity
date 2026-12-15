import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireAdmin } from '../../middleware/authorize.js';
import * as controller from './controller.js';
import {
  listNotificationsValidation,
  notificationIdValidation,
  testNotificationValidation,
} from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/', listNotificationsValidation, controller.listNotifications);
router.get('/unread-count', controller.unreadCount);
router.patch('/read-all', controller.readAll);
router.post('/test-notification', requireAdmin, testNotificationValidation, controller.testNotification);
router.patch('/:id/read', notificationIdValidation, controller.markRead);
router.delete('/:id', notificationIdValidation, controller.deleteNotification);

export default router;
