import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import { getOverview } from '../controllers/analyticsController';

const router = Router();

router.get('/overview', authenticate, requireRole('ADMIN'), getOverview);

export default router;
