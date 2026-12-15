import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { ADMIN_ROLES } from '../../utils/constants.js';
import * as controller from './controller.js';
import {
  listValidation,
  idValidation,
  applyValidation,
  updateApplicationValidation,
  createOpportunityValidation,
  updateOpportunityValidation,
} from './validation.js';

const router = Router();
const adminOnly = authorize(...ADMIN_ROLES);

router.use(authenticate);

router.get('/', listValidation, controller.list);
router.get('/recommendations', controller.recommendations);
router.get('/applications', controller.listApplications);
router.put('/applications/:applicationId', updateApplicationValidation, controller.updateApplication);
router.post('/', adminOnly, createOpportunityValidation, controller.create);
router.get('/:id', idValidation, controller.details);
router.put('/:id', adminOnly, updateOpportunityValidation, controller.update);
router.delete('/:id', adminOnly, idValidation, controller.remove);
router.post('/:id/save', idValidation, controller.save);
router.delete('/:id/save', idValidation, controller.unsave);
router.post('/:id/apply', applyValidation, controller.apply);

export default router;
