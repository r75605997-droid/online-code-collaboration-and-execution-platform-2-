import { Router } from 'express';
import { changePassword, getProfile, updateProfile } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { changePasswordSchema, updateProfileSchema } from '../utils/validators.js';

const router = Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', validateBody(updateProfileSchema), updateProfile);
router.put('/change-password', validateBody(changePasswordSchema), changePassword);

export default router;
