import { Router } from 'express';
import {
  assignCustomerRoom,
  createCustomer,
  deleteCustomer,
  getCustomerById,
  getCustomers,
  getMyDashboard,
  getMyPayments,
  getMyProfile,
  updateCustomer,
} from '../controllers/customerController.js';
import { protect, requireAdmin, requireCustomer } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  assignRoomSchema,
  createCustomerSchema,
  updateCustomerSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(protect);

// Customer self-portal endpoints (strictly uses req.user._id)
router.get('/me/dashboard', requireCustomer, getMyDashboard);
router.get('/me/profile', requireCustomer, getMyProfile);
router.get('/me/payments', requireCustomer, getMyPayments);

// Admin customer management endpoints
router.use(requireAdmin);
router.get('/', getCustomers);
router.get('/:id', getCustomerById);
router.post('/', validate(createCustomerSchema), createCustomer);
router.put('/:id', validate(updateCustomerSchema), updateCustomer);
router.patch('/:id/assign-room', validate(assignRoomSchema), assignCustomerRoom);
router.delete('/:id', deleteCustomer);

export default router;
