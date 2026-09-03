import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import { avatarUpload } from '../utils/avatarStorage';
import {
  getMe,
  updateMe,
  changePassword,
  updateMyTitle,
  updateMyBio,
  getPublicProfile,
  uploadAvatar,
  removeAvatar,
  getAllUsers,
  updateUserRole,
  updateUserStatus,
  deleteUser,
} from '../controllers/userController';

const router = Router();

router.use(authenticate);

// Self-service routes (must be registered before /:id routes).
router.get('/me', getMe);
router.put('/me', updateMe);
router.put('/me/title', updateMyTitle);
router.put('/me/bio', updateMyBio);
router.put('/me/password', changePassword);
router.put('/me/avatar', avatarUpload.single('avatar'), uploadAvatar);
router.delete('/me/avatar', removeAvatar);

// Public profile of any active user ("stalking" from the leaderboard).
router.get('/:id/profile', getPublicProfile);

// Admin user management.
router.get('/', requireRole('ADMIN'), getAllUsers);
router.put('/:id/role', requireRole('ADMIN'), updateUserRole);
router.put('/:id/status', requireRole('ADMIN'), updateUserStatus);
router.delete('/:id', requireRole('ADMIN'), deleteUser);

export default router;
