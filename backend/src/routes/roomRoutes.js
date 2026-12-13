import { Router } from 'express';
import {
  createRoom,
  deleteRoom,
  getBuilding3DData,
  getFeeHistory,
  getRoomById,
  getRooms,
  updateRoom,
  updateRoomFee,
} from '../controllers/roomController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createRoomSchema,
  updateRoomFeeSchema,
  updateRoomSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(protect);

// Accessible by both admin and customer (strictly scoped by role inside controller)
router.get('/building-3d', getBuilding3DData);

// Admin-only room & fee management routes
router.use(requireAdmin);
router.get('/fee-history', getFeeHistory);
router.get('/', getRooms);
router.get('/:id', getRoomById);
router.post('/', validate(createRoomSchema), createRoom);
router.put('/:id', validate(updateRoomSchema), updateRoom);
router.patch('/:id/fee', validate(updateRoomFeeSchema), updateRoomFee);
router.delete('/:id', deleteRoom);

export default router;
