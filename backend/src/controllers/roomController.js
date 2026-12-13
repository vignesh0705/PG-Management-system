import { Room, computeRoomState } from '../models/Room.js';
import { User } from '../models/User.js';
import { Payment } from '../models/Payment.js';
import { FeeHistory } from '../models/FeeHistory.js';
import { runWithTransaction } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getRooms = asyncHandler(async (req, res) => {
  const { floorNumber, status, search } = req.query;
  const filter = {};

  if (floorNumber !== undefined && floorNumber !== '') {
    filter.floorNumber = Number(floorNumber);
  }
  if (status && status !== 'All') {
    filter.status = status;
  }
  if (search && search.trim()) {
    filter.roomNumber = { $regex: search.trim(), $options: 'i' };
  }

  const rooms = await Room.find(filter).sort({ floorNumber: 1, roomNumber: 1 }).lean();

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const roomIds = rooms.map((r) => r._id);
  const [occupants, currentPayments] = await Promise.all([
    User.find({
      role: 'customer',
      isDeleted: false,
      assignedRoom: { $in: roomIds },
    })
      .select('fullName email mobileNumber assignedRoom joinDate')
      .lean(),
    Payment.find({
      roomId: { $in: roomIds },
      billingMonth: currentMonth,
      billingYear: currentYear,
    })
      .select('customerId roomId paymentStatus pendingAmount amountPaid roomFee dueDate')
      .lean(),
  ]);

  const paymentByCustomer = new Map(
    currentPayments.map((p) => [p.customerId.toString(), p])
  );

  const occupantsByRoom = new Map();
  for (const occ of occupants) {
    const key = occ.assignedRoom.toString();
    if (!occupantsByRoom.has(key)) occupantsByRoom.set(key, []);
    const currPay = paymentByCustomer.get(occ._id.toString()) || null;
    occupantsByRoom.get(key).push({
      ...occ,
      currentMonthPayment: currPay,
    });
  }

  const enriched = rooms.map((room) => ({
    ...room,
    occupants: occupantsByRoom.get(room._id.toString()) || [],
  }));

  return sendSuccess(res, {
    message: 'Rooms retrieved successfully',
    data: { rooms: enriched },
  });
});

export const getBuilding3DData = asyncHandler(async (req, res) => {
  if (req.user.role === 'admin') {
    const rooms = await Room.find().sort({ floorNumber: 1, roomNumber: 1 }).lean();
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const [occupants, currentPayments] = await Promise.all([
      User.find({
        role: 'customer',
        isDeleted: false,
        assignedRoom: { $ne: null },
      })
        .select('fullName email mobileNumber assignedRoom joinDate')
        .lean(),
      Payment.find({
        billingMonth: currentMonth,
        billingYear: currentYear,
      })
        .select('customerId roomId paymentStatus pendingAmount amountPaid roomFee dueDate')
        .lean(),
    ]);

    const paymentMap = new Map(
      currentPayments.map((p) => [p.customerId.toString(), p])
    );
    const occupantsByRoom = new Map();
    for (const occ of occupants) {
      const key = occ.assignedRoom.toString();
      if (!occupantsByRoom.has(key)) occupantsByRoom.set(key, []);
      occupantsByRoom.get(key).push({
        _id: occ._id,
        fullName: occ.fullName,
        mobileNumber: occ.mobileNumber,
        email: occ.email,
        currentMonthPayment: paymentMap.get(occ._id.toString()) || null,
      });
    }

    const enriched = rooms.map((r) => ({
      ...r,
      occupants: occupantsByRoom.get(r._id.toString()) || [],
    }));

    return sendSuccess(res, {
      message: '3D building data retrieved',
      data: {
        role: 'admin',
        rooms: enriched,
      },
    });
  }

  // Customer view: show building structure context for floor layout, but ONLY reveal
  // full room details for the customer's own assigned room. No other customer PII or fees!
  const allRooms = await Room.find()
    .select('roomNumber floorNumber roomType capacity occupiedBeds availableBeds monthlyFee status amenities')
    .sort({ floorNumber: 1, roomNumber: 1 })
    .lean();

  const myRoomId = req.user.assignedRoom?._id?.toString() || req.user.assignedRoom?.toString() || null;

  const now = new Date();
  const myCurrentPayment = myRoomId
    ? await Payment.findOne({
        customerId: req.user._id,
        billingMonth: now.getMonth() + 1,
        billingYear: now.getFullYear(),
      }).lean()
    : null;

  const roomsForCustomer = allRooms.map((r) => {
    const isMyRoom = myRoomId && r._id.toString() === myRoomId;
    if (isMyRoom) {
      return {
        ...r,
        isMyRoom: true,
        myPaymentStatus: myCurrentPayment?.paymentStatus || 'No Bill Yet',
        myCurrentPayment,
      };
    }
    // Non-assigned rooms expose only architectural coordinates (roomNumber, floorNumber, roomType)
    return {
      _id: r._id,
      roomNumber: r.roomNumber,
      floorNumber: r.floorNumber,
      roomType: r.roomType,
      status: 'Restricted',
      isMyRoom: false,
    };
  });

  return sendSuccess(res, {
    message: 'Customer 3D building data retrieved',
    data: {
      role: 'customer',
      assignedRoomId: myRoomId,
      rooms: roomsForCustomer,
    },
  });
});

export const getRoomById = asyncHandler(async (req, res) => {
  const room = await Room.findById(req.params.id).lean();
  if (!room) {
    throw new AppError('Room not found', 404);
  }

  const [occupants, feeHistory] = await Promise.all([
    User.find({
      role: 'customer',
      isDeleted: false,
      assignedRoom: room._id,
    })
      .select('fullName email mobileNumber emergencyContact joinDate')
      .lean(),
    FeeHistory.find({ roomId: room._id }).sort({ updatedDate: -1 }).lean(),
  ]);

  const occupantIds = occupants.map((o) => o._id);
  const now = new Date();
  const currentPayments = await Payment.find({
    customerId: { $in: occupantIds },
    billingMonth: now.getMonth() + 1,
    billingYear: now.getFullYear(),
  }).lean();
  const payMap = new Map(currentPayments.map((p) => [p.customerId.toString(), p]));

  return sendSuccess(res, {
    message: 'Room details retrieved',
    data: {
      room: {
        ...room,
        occupants: occupants.map((o) => ({
          ...o,
          currentMonthPayment: payMap.get(o._id.toString()) || null,
        })),
      },
      feeHistory,
    },
  });
});

export const createRoom = asyncHandler(async (req, res) => {
  const { roomNumber, floorNumber, roomType, capacity, monthlyFee, status, amenities, notes } = req.body;

  const existing = await Room.findOne({ roomNumber: roomNumber.toUpperCase().trim() });
  if (existing) {
    throw new AppError(`Room ${roomNumber.toUpperCase()} already exists`, 409);
  }

  const room = await Room.create({
    roomNumber: roomNumber.toUpperCase().trim(),
    floorNumber,
    roomType,
    capacity,
    occupiedBeds: 0,
    monthlyFee,
    status: status === 'Maintenance' ? 'Maintenance' : 'Available',
    amenities: amenities?.length ? amenities : undefined,
    notes,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: `Room ${room.roomNumber} created successfully`,
    data: { room },
  });
});

export const updateRoom = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const result = await runWithTransaction(async (session) => {
    const room = await Room.findById(id).session(session);
    if (!room) {
      throw new AppError('Room not found', 404);
    }

    if (updates.capacity !== undefined && updates.capacity < room.occupiedBeds) {
      throw new AppError(
        `Cannot reduce capacity to ${updates.capacity}; ${room.occupiedBeds} bed(s) are currently occupied`,
        400
      );
    }

    if (updates.status === 'Maintenance' && room.occupiedBeds > 0) {
      throw new AppError(
        `Cannot mark Room ${room.roomNumber} as Maintenance while ${room.occupiedBeds} customer(s) are assigned`,
        400
      );
    }

    const oldFee = room.monthlyFee;
    const newFee = updates.monthlyFee !== undefined ? Number(updates.monthlyFee) : oldFee;

    if (updates.roomNumber !== undefined) {
      const normalized = updates.roomNumber.toUpperCase().trim();
      if (normalized !== room.roomNumber) {
        const dup = await Room.findOne({ roomNumber: normalized, _id: { $ne: room._id } }).session(session);
        if (dup) throw new AppError(`Room ${normalized} already exists`, 409);
        room.roomNumber = normalized;
        // Keep denormalized roomNumber in assigned customers synced
        await User.updateMany(
          { assignedRoom: room._id, isDeleted: false },
          { $set: { assignedRoomNumber: normalized } },
          { session }
        );
      }
    }

    if (updates.floorNumber !== undefined) room.floorNumber = updates.floorNumber;
    if (updates.roomType !== undefined) room.roomType = updates.roomType;
    if (updates.capacity !== undefined) room.capacity = updates.capacity;
    if (updates.amenities !== undefined) room.amenities = updates.amenities;
    if (updates.notes !== undefined) room.notes = updates.notes;

    const requestedStatus = updates.status !== undefined ? updates.status : room.status;
    const { availableBeds, status } = computeRoomState(
      room.capacity,
      room.occupiedBeds,
      requestedStatus
    );
    room.availableBeds = availableBeds;
    room.status = status;
    room.monthlyFee = newFee;

    await room.save({ session });

    // Record fee change history without altering existing bills
    if (newFee !== oldFee) {
      await FeeHistory.create(
        [
          {
            roomId: room._id,
            roomNumber: room.roomNumber,
            oldFee,
            newFee,
            updatedDate: new Date(),
            updatedBy: req.user._id,
            updatedByName: `${req.user.fullName} (${req.user.email})`,
            reason: 'Updated via room settings',
          },
        ],
        { session }
      );
    }

    return room;
  });

  return sendSuccess(res, {
    message: `Room ${result.roomNumber} updated successfully`,
    data: { room: result },
  });
});

export const updateRoomFee = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { monthlyFee, reason } = req.body;

  const { room, historyEntry } = await runWithTransaction(async (session) => {
    const room = await Room.findById(id).session(session);
    if (!room) {
      throw new AppError('Room not found', 404);
    }

    const oldFee = room.monthlyFee;
    const newFee = Number(monthlyFee);

    if (oldFee === newFee) {
      throw new AppError(`Room ${room.roomNumber} already has a monthly fee of ₹${newFee}`, 400);
    }

    room.monthlyFee = newFee;
    await room.save({ session });

    const [historyEntry] = await FeeHistory.create(
      [
        {
          roomId: room._id,
          roomNumber: room.roomNumber,
          oldFee,
          newFee,
          updatedDate: new Date(),
          updatedBy: req.user._id,
          updatedByName: `${req.user.fullName} (${req.user.email})`,
          reason: reason || 'Monthly fee updated by admin',
        },
      ],
      { session }
    );

    return { room, historyEntry };
  });

  return sendSuccess(res, {
    message: `Room ${room.roomNumber} monthly fee updated from ₹${historyEntry.oldFee} to ₹${historyEntry.newFee}. Future billing cycles will apply the new fee.`,
    data: { room, feeHistory: historyEntry },
  });
});

export const getFeeHistory = asyncHandler(async (req, res) => {
  const { roomId } = req.query;
  const filter = {};
  if (roomId) filter.roomId = roomId;

  const history = await FeeHistory.find(filter)
    .populate('roomId', 'roomNumber floorNumber roomType monthlyFee')
    .sort({ updatedDate: -1 })
    .lean();

  return sendSuccess(res, {
    message: 'Room fee history retrieved',
    data: { feeHistory: history },
  });
});

export const deleteRoom = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const room = await Room.findById(id);

  if (!room) {
    throw new AppError('Room not found', 404);
  }

  const activeOccupants = await User.countDocuments({
    role: 'customer',
    isDeleted: false,
    assignedRoom: room._id,
  });

  if (room.occupiedBeds > 0 || activeOccupants > 0) {
    throw new AppError(
      `Cannot delete Room ${room.roomNumber} because it has active occupants. Reassign or remove occupants first.`,
      400
    );
  }

  await Room.deleteOne({ _id: room._id });

  return sendSuccess(res, {
    message: `Room ${room.roomNumber} deleted successfully`,
    data: null,
  });
});
