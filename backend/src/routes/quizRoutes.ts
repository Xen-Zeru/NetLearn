import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import {
  getQuizzes,
  getQuiz,
  submitQuiz,
  checkAnswer,
  adminGetAllQuizzes,
  createQuiz,
  updateQuiz,
  updateQuizStatus,
  deleteQuiz,
} from '../controllers/quizController';

const router = Router();

router.use(authenticate);

// Admin routes must be registered before /:id.
router.get('/admin/all', requireRole('ADMIN'), adminGetAllQuizzes);
router.post('/', requireRole('ADMIN'), createQuiz);
router.put('/:id/status', requireRole('ADMIN'), updateQuizStatus);

router.get('/', getQuizzes);
router.get('/:id', getQuiz);
router.post('/:id/check', checkAnswer);
router.post('/:id/submit', submitQuiz);
router.put('/:id', requireRole('ADMIN'), updateQuiz);
router.delete('/:id', requireRole('ADMIN'), deleteQuiz);

export default router;
