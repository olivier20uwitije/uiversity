import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as controller from './controller.js';
import { idValidation, createGoalValidation, recommendPathValidation } from './validation.js';

const router = Router();

router.use(authenticate);

router.get('/profiles', controller.listProfiles);
router.get('/goals', controller.listGoals);
router.post('/goals', createGoalValidation, controller.createGoal);
router.delete('/goals/:id', idValidation, controller.deleteGoal);
router.post('/recommend-path', recommendPathValidation, controller.recommendPath);
router.get('/:id/roadmap', idValidation, controller.roadmap);
router.get('/:id', idValidation, controller.profileDetails);

export default router;
