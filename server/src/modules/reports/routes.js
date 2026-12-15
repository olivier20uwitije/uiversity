import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireAdmin } from '../../middleware/authorize.js';
import { uploadReportAttachment, uploadSingle } from '../../middleware/upload.js';
import * as controller from './controller.js';
import {
  reportIdValidation,
  listMyReportsValidation,
  createReportValidation,
  listAdminReportsValidation,
  updateAdminReportValidation,
} from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/my', listMyReportsValidation, controller.listMyReports);
router.get('/my/:id', reportIdValidation, controller.getMyReport);
router.post('/my', uploadSingle(uploadReportAttachment), createReportValidation, controller.createReport);

router.get('/', requireAdmin, listAdminReportsValidation, controller.listAdminReports);
router.get('/admin/analytics', requireAdmin, controller.analytics);
router.get('/admin', requireAdmin, listAdminReportsValidation, controller.listAdminReports);
router.get('/admin/:id', requireAdmin, reportIdValidation, controller.getAdminReport);
router.put('/admin/:id', requireAdmin, updateAdminReportValidation, controller.updateAdminReport);

export default router;
