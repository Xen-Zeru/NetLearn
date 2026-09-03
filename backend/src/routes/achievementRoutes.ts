import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import {
  getAchievements,
  getMyAchievements,
  getAchievementById,
  adminGetAllAchievements,
  createAchievement,
  updateAchievement,
  updateAchievementStatus,
  deleteAchievement,
  getAchievementStats,
} from '../controllers/achievementController';

const router = Router();

router.use(authenticate);

// Static and admin routes must be registered before /:id.
router.get('/my', getMyAchievements);
router.get('/admin/all', requireRole('ADMIN'), adminGetAllAchievements);
router.post('/', requireRole('ADMIN'), createAchievement);
router.put('/:id/status', requireRole('ADMIN'), updateAchievementStatus);
router.get('/:id/stats', requireRole('ADMIN'), getAchievementStats);

router.get('/', getAchievements);
router.get('/:id', getAchievementById);
router.put('/:id', requireRole('ADMIN'), updateAchievement);
router.delete('/:id', requireRole('ADMIN'), deleteAchievement);

export default router;
