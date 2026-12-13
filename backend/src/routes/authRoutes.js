import { Router } from 'express';
import {
  adminLogin,
  changeCustomerPassword,
  customerLogin,
  getMe,
  logout,
} from '../controllers/authController.js';
import { protect, requireCustomer } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  adminLoginSchema,
  changePasswordSchema,
  customerLoginSchema,
} from '../validators/schemas.js';

const router = Router();

router.post('/admin/login', validate(adminLoginSchema), adminLogin);
router.post('/customer/login', validate(customerLoginSchema), customerLogin);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.patch('/change-password', protect, requireCustomer, validate(changePasswordSchema), changeCustomerPassword);

export default router;
