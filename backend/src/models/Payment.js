import mongoose from 'mongoose';

const transactionEntrySchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: [0.01, 'Payment amount must be greater than zero'],
    },
    paidAt: {
      type: Date,
      default: Date.now,
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'UPI', 'Bank Transfer', 'Card', 'Other'],
      default: 'UPI',
    },
    reference: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { _id: true }
);

const paymentSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    customerSnapshot: {
      fullName: { type: String, required: true },
      email: { type: String, required: true },
      mobileNumber: { type: String, default: '' },
    },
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
    billingMonth: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    billingYear: {
      type: Number,
      required: true,
      min: 2020,
      max: 2100,
    },
    roomFee: {
      type: Number,
      required: true,
      min: 0,
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    pendingAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentDate: {
      type: Date,
      default: null,
    },
    dueDate: {
      type: Date,
      required: true,
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Pending', 'Partially Paid'],
      default: 'Pending',
      index: true,
    },
    transactions: {
      type: [transactionEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate bills for the same customer and billing month/year
paymentSchema.index({ customerId: 1, billingMonth: 1, billingYear: 1 }, { unique: true });
paymentSchema.index({ billingYear: -1, billingMonth: -1, paymentStatus: 1 });
paymentSchema.index({ roomId: 1, billingYear: -1, billingMonth: -1 });

paymentSchema.pre('validate', function recalculateAmounts(next) {
  if (this.amountPaid > this.roomFee) {
    return next(new Error('Amount paid cannot exceed the monthly room fee'));
  }

  this.pendingAmount = Math.max(0, Number((this.roomFee - this.amountPaid).toFixed(2)));

  if (this.amountPaid <= 0) {
    this.paymentStatus = 'Pending';
  } else if (this.pendingAmount === 0) {
    this.paymentStatus = 'Paid';
  } else {
    this.paymentStatus = 'Partially Paid';
  }

  next();
});

export const Payment = mongoose.model('Payment', paymentSchema);
