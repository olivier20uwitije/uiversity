import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireAdmin } from '../../middleware/authorize.js';
import * as controller from './controller.js';
import {
  listPostsValidation,
  postIdValidation,
  createPostValidation,
  updatePostValidation,
  createCommentValidation,
  commentIdValidation,
  updateCommentValidation,
  reactValidation,
  createReportValidation,
  listReportsValidation,
  updateReportValidation,
} from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/posts', listPostsValidation, controller.listPosts);
router.post('/posts', createPostValidation, controller.createPost);
router.get('/posts/:id', postIdValidation, controller.getPost);
router.put('/posts/:id', updatePostValidation, controller.updatePost);
router.delete('/posts/:id', postIdValidation, controller.deletePost);
router.post('/posts/:id/comments', createCommentValidation, controller.createComment);
router.post('/posts/:id/react', reactValidation, controller.react);
router.delete('/posts/:id/react', postIdValidation, controller.unreact);
router.put('/comments/:id', updateCommentValidation, controller.updateComment);
router.delete('/comments/:id', commentIdValidation, controller.deleteComment);

router.post('/reports', createReportValidation, controller.createReport);
router.get('/reports', requireAdmin, listReportsValidation, controller.listReports);
router.put('/reports/:id', requireAdmin, updateReportValidation, controller.updateReport);

export default router;
