import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as controller from './controller.js';
import {
  catalogValidation,
  upsertUserSkillValidation,
  skillIdValidation,
  gapValidation,
  createGoalValidation,
  updateGoalValidation,
  idValidation,
  createEvidenceValidation,
  updateEvidenceValidation,
} from './validation.js';

const router = Router();

router.use(authenticate);

router.get('/catalog', catalogValidation, controller.catalog);
router.get('/profile', controller.profile);
router.post('/', upsertUserSkillValidation, controller.upsertSkill);
router.delete('/:skillId', skillIdValidation, controller.removeSkill);
router.get('/gap', gapValidation, controller.gap);
router.get('/goals', controller.listGoals);
router.post('/goals', createGoalValidation, controller.createGoal);
router.put('/goals/:id', updateGoalValidation, controller.updateGoal);
router.delete('/goals/:id', idValidation, controller.deleteGoal);
router.get('/evidence', controller.listEvidence);
router.post('/evidence', createEvidenceValidation, controller.createEvidence);
router.put('/evidence/:id', updateEvidenceValidation, controller.updateEvidence);
router.delete('/evidence/:id', idValidation, controller.deleteEvidence);
router.get('/charts', controller.charts);

export default router;
