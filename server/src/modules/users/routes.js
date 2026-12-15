import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as controller from './controller.js';
import { changePasswordValidation, updateProfileValidation, updateSettingsValidation } from './validation.js';

const router = Router();

router.get('/academic', controller.academic);
router.use(authenticate);
router.get('/profile', controller.profile);
router.put('/profile', updateProfileValidation, controller.updateProfile);
router.post('/avatar', controller.avatarUpload, controller.avatar);
router.get('/settings', controller.settings);
router.put('/settings', updateSettingsValidation, controller.updateSettings);
router.post('/change-password', changePasswordValidation, controller.changePassword);
router.get('/directory', controller.directory);

export default router;
