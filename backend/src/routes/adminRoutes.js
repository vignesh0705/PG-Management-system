import { Router } from 'express';
import { getAdminDashboard } from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, requireAdmin);
router.get('/dashboard', getAdminDashboard);

export default router;
