import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize, requireAdmin } from '../../middleware/authorize.js';
import { ROLES } from '../../utils/constants.js';
import * as controller from './controller.js';
import {
  createUserValidation,
  departmentValidation,
  facultyValidation,
  listUsersValidation,
  settingValidation,
  universityValidation,
  updateUserValidation,
  userIdValidation,
} from './validation.js';

const router = Router();
const platformOnly = authorize(ROLES.PLATFORM_ADMIN);

router.use(authenticate);
router.use(requireAdmin);

router.get('/overview', controller.overview);

router.get('/users', listUsersValidation, controller.listUsers);
router.post('/users', createUserValidation, controller.createUser);
router.get('/users/:id', userIdValidation, controller.getUser);
router.put('/users/:id', updateUserValidation, controller.updateUser);
router.delete('/users/:id', platformOnly, userIdValidation, controller.deleteUser);

router.get('/universities', controller.listUniversities);
router.post('/universities', universityValidation, controller.saveUniversity);
router.put('/universities/:id', universityValidation, controller.saveUniversity);
router.delete('/universities/:id', platformOnly, userIdValidation, controller.deleteUniversity);

router.get('/faculties', controller.listFaculties);
router.post('/faculties', facultyValidation, controller.saveFaculty);
router.put('/faculties/:id', facultyValidation, controller.saveFaculty);
router.delete('/faculties/:id', platformOnly, userIdValidation, controller.deleteFaculty);

router.get('/departments', controller.listDepartments);
router.post('/departments', departmentValidation, controller.saveDepartment);
router.put('/departments/:id', departmentValidation, controller.saveDepartment);
router.delete('/departments/:id', platformOnly, userIdValidation, controller.deleteDepartment);

router.get('/settings', controller.listSettings);
router.put('/settings/:key', platformOnly, settingValidation, controller.saveSetting);

export default router;
