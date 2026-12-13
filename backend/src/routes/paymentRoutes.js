import { Router } from 'express';
import {
  generateMonthlyBills,
  getPaymentById,
  getPayments,
  getPendingPayments,
  recordPayment,
} from '../controllers/paymentController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { generateBillsSchema, recordPaymentSchema } from '../validators/schemas.js';

const router = Router();

router.use(protect, requireAdmin);

router.get('/', getPayments);
router.get('/pending', getPendingPayments);
router.post('/generate', validate(generateBillsSchema), generateMonthlyBills);
router.get('/:id', getPaymentById);
router.post('/:id/pay', validate(recordPaymentSchema), recordPayment);

export default router;
