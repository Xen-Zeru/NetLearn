import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import {
  getLessonsByTopic,
  getLesson,
  completeLesson,
  adminGetAllLessons,
  createLesson,
  updateLesson,
  updateLessonStatus,
  deleteLesson,
} from '../controllers/lessonController';

const router = Router();

router.use(authenticate);

// Admin routes must be registered before /:id.
router.get('/admin/all', requireRole('ADMIN'), adminGetAllLessons);
router.post('/', requireRole('ADMIN'), createLesson);
router.put('/:id/status', requireRole('ADMIN'), updateLessonStatus);

router.get('/topic/:topicId', getLessonsByTopic);
router.get('/:id', getLesson);
router.post('/:id/complete', completeLesson);
router.put('/:id', requireRole('ADMIN'), updateLesson);
router.delete('/:id', requireRole('ADMIN'), deleteLesson);

export default router;
