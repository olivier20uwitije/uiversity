import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { ROLES, ADMIN_ROLES } from '../../utils/constants.js';
import * as controller from './controller.js';
import {
  idValidation,
  createCourseValidation,
  updateCourseValidation,
  progressValidation,
  createMaterialValidation,
  materialIdValidation,
  createAssignmentValidation,
  updateAssignmentValidation,
  submitAssignmentValidation,
  createExamValidation,
  updateExamValidation,
} from './validation.js';

const router = Router();
const lecturerOnly = authorize(ROLES.LECTURER, ...ADMIN_ROLES);
const studentOnly = authorize(ROLES.STUDENT);

router.use(authenticate);

router.get('/', controller.list);

router.get('/assignments', controller.listAssignments);
router.post('/assignments', lecturerOnly, createAssignmentValidation, controller.createAssignment);
router.get('/assignments/:id', idValidation, controller.assignmentDetails);
router.put('/assignments/:id', lecturerOnly, updateAssignmentValidation, controller.updateAssignment);
router.delete('/assignments/:id', lecturerOnly, idValidation, controller.deleteAssignment);
router.post('/assignments/:id/submit', studentOnly, submitAssignmentValidation, controller.submitAssignment);
router.get('/assignments/:id/submission', idValidation, controller.getSubmission);

router.get('/exams', controller.listExams);
router.post('/exams', lecturerOnly, createExamValidation, controller.createExam);
router.put('/exams/:id', lecturerOnly, updateExamValidation, controller.updateExam);
router.delete('/exams/:id', lecturerOnly, idValidation, controller.deleteExam);

router.delete('/materials/:materialId', lecturerOnly, materialIdValidation, controller.deleteMaterial);

router.post('/', lecturerOnly, createCourseValidation, controller.create);
router.get('/:id', idValidation, controller.details);
router.put('/:id', lecturerOnly, updateCourseValidation, controller.update);
router.delete('/:id', lecturerOnly, idValidation, controller.remove);
router.post('/:id/enroll', studentOnly, idValidation, controller.enroll);
router.put('/:id/progress', studentOnly, progressValidation, controller.updateProgress);
router.get('/:id/materials', idValidation, controller.listMaterials);
router.post('/:id/materials', lecturerOnly, controller.materialUpload, createMaterialValidation, controller.createMaterial);
router.post('/:id/bookmark', idValidation, controller.bookmark);
router.delete('/:id/bookmark', idValidation, controller.unbookmark);

export default router;
