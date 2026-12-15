import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as controller from './controller.js';
import { forgotPasswordValidation, loginValidation, registerValidation, resetPasswordValidation } from './validation.js';

const router = Router();

router.post('/register', registerValidation, controller.register);
router.post('/login', loginValidation, controller.login);
router.post('/forgot-password', forgotPasswordValidation, controller.forgotPassword);
router.post('/reset-password/:token', resetPasswordValidation, controller.resetPassword);
router.post('/logout', controller.logout);
router.get('/me', authenticate, controller.me);

export default router;
