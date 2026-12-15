import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as controller from './controller.js';
import {
  userIdValidation,
  itemIdValidation,
  createItemValidation,
  updateItemValidation,
  privacyValidation,
} from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/me', controller.me);
router.get('/items', controller.listItems);
router.post('/items', controller.itemUpload, createItemValidation, controller.createItem);
router.put('/items/:id', controller.itemUpload, updateItemValidation, controller.updateItem);
router.delete('/items/:id', itemIdValidation, controller.deleteItem);
router.put('/privacy', privacyValidation, controller.updatePrivacy);
router.get('/:userId', userIdValidation, controller.publicPortfolio);

export default router;
