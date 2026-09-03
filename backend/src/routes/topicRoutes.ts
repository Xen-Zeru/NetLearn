import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import {
  getTopics,
  getTopic,
  adminGetAllTopics,
  createTopic,
  updateTopic,
  updateTopicStatus,
  deleteTopic,
} from '../controllers/topicController';

const router = Router();

router.use(authenticate);

// Admin routes must be registered before the /:id route.
router.get('/admin/all', requireRole('ADMIN'), adminGetAllTopics);
router.post('/', requireRole('ADMIN'), createTopic);
router.put('/:id/status', requireRole('ADMIN'), updateTopicStatus);

router.get('/', getTopics);
router.get('/:id', getTopic);
router.put('/:id', requireRole('ADMIN'), updateTopic);
router.delete('/:id', requireRole('ADMIN'), deleteTopic);

export default router;
