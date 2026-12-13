import mongoose from 'mongoose';

const feeHistorySchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      index: true,
    },
    roomNumber: {
      type: String,
      required: true,
    },
    oldFee: {
      type: Number,
      required: true,
      min: 0,
    },
    newFee: {
      type: Number,
      required: true,
      min: 0,
    },
    updatedDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedByName: {
      type: String,
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

feeHistorySchema.index({ roomId: 1, updatedDate: -1 });

export const FeeHistory = mongoose.model('FeeHistory', feeHistorySchema);
