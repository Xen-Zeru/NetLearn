import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware';
import { getLeaderboard } from '../controllers/leaderboardController';

const router = Router();

router.use(authenticate);

router.get('/', getLeaderboard);

export default router;
