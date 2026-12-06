import { Router } from 'express';
import { executeCode } from '../controllers/executeController.js';
import { protect } from '../middleware/authMiddleware.js';
import { executeLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { executeCodeSchema } from '../utils/validators.js';

const router = Router();

router.post('/', protect, executeLimiter, validateBody(executeCodeSchema), executeCode);

export default router;
