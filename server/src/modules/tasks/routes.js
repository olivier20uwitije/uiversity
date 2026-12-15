import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as controller from './controller.js';
import { idValidation, listTasksValidation, createTaskValidation, updateTaskValidation } from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/', listTasksValidation, controller.list);
router.post('/', createTaskValidation, controller.create);
router.get('/:id', idValidation, controller.details);
router.put('/:id', updateTaskValidation, controller.update);
router.delete('/:id', idValidation, controller.remove);
router.patch('/:id/complete', idValidation, controller.toggleComplete);

export default router;
