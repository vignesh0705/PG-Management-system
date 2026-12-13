import mongoose from 'mongoose';

export const computeRoomState = (capacity, occupiedBeds, requestedStatus) => {
  if (occupiedBeds < 0) {
    throw new Error('Occupied beds cannot be negative');
  }
  if (occupiedBeds > capacity) {
    throw new Error(`Occupied beds (${occupiedBeds}) cannot exceed room capacity (${capacity})`);
  }

  const availableBeds = Math.max(0, capacity - occupiedBeds);
  let status;

  if (requestedStatus === 'Maintenance') {
    if (occupiedBeds > 0) {
      throw new Error('Cannot set room to Maintenance while beds are occupied');
    }
    status = 'Maintenance';
  } else if (occupiedBeds === 0) {
    status = 'Available';
  } else if (occupiedBeds >= capacity) {
    status = 'Full';
  } else {
    status = 'Partially Occupied';
  }

  return { availableBeds, status };
};

const roomSchema = new mongoose.Schema(
  {
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    floorNumber: {
      type: Number,
      required: [true, 'Floor number is required'],
      min: [0, 'Floor number must be 0 or greater'],
      max: [50, 'Floor number cannot exceed 50'],
      index: true,
    },
    roomType: {
      type: String,
      enum: ['Single', 'Double', 'Triple', 'Four Sharing', 'Suite'],
      required: [true, 'Room type is required'],
    },
    capacity: {
      type: Number,
      required: [true, 'Room capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [20, 'Capacity cannot exceed 20'],
    },
    occupiedBeds: {
      type: Number,
      default: 0,
      min: 0,
    },
    availableBeds: {
      type: Number,
      default: 0,
      min: 0,
    },
    monthlyFee: {
      type: Number,
      required: [true, 'Monthly room fee is required'],
      min: [0, 'Monthly fee cannot be negative'],
    },
    status: {
      type: String,
      enum: ['Available', 'Partially Occupied', 'Full', 'Maintenance'],
      default: 'Available',
      index: true,
    },
    amenities: {
      type: [String],
      default: ['WiFi', 'Bed & Mattress', 'Wardrobe'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

roomSchema.index({ floorNumber: 1, roomNumber: 1 });

roomSchema.pre('validate', function syncOccupancyAndStatus(next) {
  try {
    const { availableBeds, status } = computeRoomState(
      this.capacity,
      this.occupiedBeds,
      this.status
    );
    this.availableBeds = availableBeds;
    this.status = status;
    next();
  } catch (err) {
    next(err);
  }
});

export const Room = mongoose.model('Room', roomSchema);
