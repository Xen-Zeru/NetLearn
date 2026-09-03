import { Router } from 'express';
import { getStats } from '../controllers/adminController';
import { authenticate, requireRole } from '../middleware/authMiddleware';

const router = Router();

router.get('/stats', authenticate, requireRole('ADMIN'), getStats);

export default router;
