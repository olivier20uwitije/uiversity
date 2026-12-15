import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import * as controller from './controller.js';
import {
  createConversationValidation,
  conversationIdValidation,
  chatValidation,
  summarizeValidation,
  practiceQuestionsValidation,
  flashcardsValidation,
  addBookmarkValidation,
  removeBookmarkValidation,
  createHistoryValidation,
} from './validation.js';

const router = Router();
router.use(authenticate);

router.get('/status', controller.status);

router.get('/conversations', controller.listConversations);
router.post('/conversations', createConversationValidation, controller.createConversation);

router.post('/chat', chatValidation, controller.chat);
router.post('/summarize', summarizeValidation, controller.summarize);
router.post('/practice-questions', practiceQuestionsValidation, controller.practiceQuestions);
router.post('/flashcards', flashcardsValidation, controller.flashcards);

router.get('/bookmarks', controller.listBookmarks);
router.post('/bookmarks', addBookmarkValidation, controller.addBookmark);
router.delete('/bookmarks/:targetType/:targetId', removeBookmarkValidation, controller.removeBookmark);

router.get('/resources', controller.listResources);
router.get('/history', controller.listHistory);
router.post('/history', createHistoryValidation, controller.createHistory);

router.get('/:id', conversationIdValidation, controller.getConversation);
router.delete('/:id', conversationIdValidation, controller.deleteConversation);

export default router;
