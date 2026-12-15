import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as controller from './controller.js';

const router = Router();
router.use(authenticate);
router.get('/', controller.getDashboard);
router.get('/student', controller.getDashboard);

export default router;
