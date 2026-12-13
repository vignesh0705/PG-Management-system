import { Router } from 'express';
import { getReportsOverview } from '../controllers/reportController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, requireAdmin);
router.get('/overview', getReportsOverview);

export default router;
