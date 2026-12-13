import { Room, computeRoomState } from '../models/Room.js';
import { AppError } from '../utils/AppError.js';

export const releaseRoomBed = async (roomId, session = null) => {
  if (!roomId) return null;

  const room = await Room.findOneAndUpdate(
    { _id: roomId, occupiedBeds: { $gt: 0 } },
    { $inc: { occupiedBeds: -1 } },
    { new: true, session }
  );

  if (!room) return null;

  const { availableBeds, status } = computeRoomState(room.capacity, room.occupiedBeds, room.status);
  room.availableBeds = availableBeds;
  room.status = status;
  await room.save({ session });
  return room;
};

export const occupyRoomBed = async (roomId, session = null) => {
  if (!roomId) return null;

  const existing = await Room.findById(roomId).session(session);
  if (!existing) {
    throw new AppError('Selected room does not exist', 404);
  }
  if (existing.status === 'Maintenance') {
    throw new AppError(`Room ${existing.roomNumber} is currently under Maintenance`, 400);
  }

  const updated = await Room.findOneAndUpdate(
    {
      _id: roomId,
      status: { $ne: 'Maintenance' },
      $expr: { $lt: ['$occupiedBeds', '$capacity'] },
    },
    { $inc: { occupiedBeds: 1 } },
    { new: true, session }
  );

  if (!updated) {
    throw new AppError(`Room ${existing.roomNumber} is already at full capacity`, 400);
  }

  const { availableBeds, status } = computeRoomState(
    updated.capacity,
    updated.occupiedBeds,
    updated.status
  );
  updated.availableBeds = availableBeds;
  updated.status = status;
  await updated.save({ session });
  return updated;
};

/**
 * Reassigns a customer from their current room to newRoomId (or null to unassign).
 * Enforces single-room assignment and capacity limits atomically.
 */
export const reassignCustomerRoom = async (customer, newRoomId, session = null) => {
  const currentRoomId = customer.assignedRoom ? customer.assignedRoom.toString() : null;
  const targetRoomId = newRoomId ? newRoomId.toString() : null;

  if (currentRoomId === targetRoomId) {
    return currentRoomId ? Room.findById(currentRoomId).session(session) : null;
  }

  if (currentRoomId) {
    await releaseRoomBed(currentRoomId, session);
  }

  if (!targetRoomId) {
    customer.assignedRoom = null;
    customer.assignedRoomNumber = null;
    return null;
  }

  const newRoom = await occupyRoomBed(targetRoomId, session);
  customer.assignedRoom = newRoom._id;
  customer.assignedRoomNumber = newRoom.roomNumber;
  return newRoom;
};
