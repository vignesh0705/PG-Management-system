import { Payment } from '../models/Payment.js';
import { User } from '../models/User.js';
import { runWithTransaction } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const generateMonthlyBills = asyncHandler(async (req, res) => {
  const { billingMonth, billingYear, dueDay = 5, customerIds } = req.body;

  const dueDate = new Date(Date.UTC(billingYear, billingMonth - 1, dueDay, 23, 59, 59));

  const customerQuery = {
    role: 'customer',
    isDeleted: false,
    isActive: true,
    assignedRoom: { $ne: null },
  };
  if (customerIds?.length) {
    customerQuery._id = { $in: customerIds };
  }

  const customers = await User.find(customerQuery)
    .populate('assignedRoom', 'roomNumber monthlyFee status')
    .lean();

  if (customers.length === 0) {
    throw new AppError('No active customers with assigned rooms found to bill', 400);
  }

  const existingBills = await Payment.find({
    billingMonth,
    billingYear,
    customerId: { $in: customers.map((c) => c._id) },
  })
    .select('customerId')
    .lean();

  const alreadyBilledSet = new Set(existingBills.map((b) => b.customerId.toString()));

  const toCreate = [];
  const skippedCustomers = [];

  for (const cust of customers) {
    if (alreadyBilledSet.has(cust._id.toString())) {
      skippedCustomers.push({
        _id: cust._id,
        fullName: cust.fullName,
        reason: 'Bill already exists for this month',
      });
      continue;
    }
    if (!cust.assignedRoom) continue;

    // Lock room's current monthlyFee on the bill so future fee changes do not alter it
    const roomFee = Number(cust.assignedRoom.monthlyFee);
    toCreate.push({
      customerId: cust._id,
      customerSnapshot: {
        fullName: cust.fullName,
        email: cust.email,
        mobileNumber: cust.mobileNumber || '',
      },
      roomId: cust.assignedRoom._id,
      roomNumber: cust.assignedRoom.roomNumber,
      billingMonth,
      billingYear,
      roomFee,
      amountPaid: 0,
      pendingAmount: roomFee,
      dueDate,
      paymentStatus: roomFee === 0 ? 'Paid' : 'Pending',
    });
  }

  let createdBills = [];
  if (toCreate.length > 0) {
    createdBills = await Payment.insertMany(toCreate, { ordered: false });
  }

  return sendSuccess(res, {
    statusCode: createdBills.length > 0 ? 201 : 200,
    message: `Generated ${createdBills.length} bill(s) for ${billingMonth}/${billingYear}. Skipped ${skippedCustomers.length} existing bill(s).`,
    data: {
      createdCount: createdBills.length,
      skippedCount: skippedCustomers.length,
      createdBills,
      skippedCustomers,
    },
  });
});

export const getPayments = asyncHandler(async (req, res) => {
  const {
    month,
    year,
    roomId,
    customerId,
    status,
    overdue,
    search = '',
    page = 1,
    limit = 15,
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));

  const filter = {};
  if (month) filter.billingMonth = Number(month);
  if (year) filter.billingYear = Number(year);
  if (roomId) filter.roomId = roomId;
  if (customerId) filter.customerId = customerId;

  if (status && status !== 'All') {
    if (status === 'Unpaid') {
      filter.paymentStatus = { $in: ['Pending', 'Partially Paid'] };
    } else {
      filter.paymentStatus = status;
    }
  }

  if (overdue === 'true') {
    filter.paymentStatus = { $in: ['Pending', 'Partially Paid'] };
    filter.dueDate = { $lt: new Date() };
  }

  if (search.trim()) {
    const q = search.trim();
    filter.$or = [
      { 'customerSnapshot.fullName': { $regex: q, $options: 'i' } },
      { 'customerSnapshot.mobileNumber': { $regex: q, $options: 'i' } },
      { 'customerSnapshot.email': { $regex: q, $options: 'i' } },
      { roomNumber: { $regex: q, $options: 'i' } },
    ];
  }

  const [total, payments] = await Promise.all([
    Payment.countDocuments(filter),
    Payment.find(filter)
      .populate('customerId', 'fullName email mobileNumber isDeleted')
      .populate('roomId', 'roomNumber floorNumber roomType monthlyFee')
      .sort({ billingYear: -1, billingMonth: -1, createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
  ]);

  const now = new Date();
  const enriched = payments.map((p) => ({
    ...p,
    isOverdue: p.paymentStatus !== 'Paid' && new Date(p.dueDate) < now,
  }));

  return sendSuccess(res, {
    message: 'Payments retrieved successfully',
    data: { payments: enriched },
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

export const getPendingPayments = asyncHandler(async (req, res) => {
  const {
    month,
    year,
    roomId,
    status,
    overdueOnly,
    search = '',
    page = 1,
    limit = 10,
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));

  const filter = {
    paymentStatus: { $in: ['Pending', 'Partially Paid'] },
  };

  if (status && (status === 'Pending' || status === 'Partially Paid')) {
    filter.paymentStatus = status;
  }
  if (month) filter.billingMonth = Number(month);
  if (year) filter.billingYear = Number(year);
  if (roomId) filter.roomId = roomId;
  if (overdueOnly === 'true') {
    filter.dueDate = { $lt: new Date() };
  }

  if (search.trim()) {
    const q = search.trim();
    filter.$or = [
      { 'customerSnapshot.fullName': { $regex: q, $options: 'i' } },
      { 'customerSnapshot.mobileNumber': { $regex: q, $options: 'i' } },
      { roomNumber: { $regex: q, $options: 'i' } },
    ];
  }

  const [total, payments, summaryAgg] = await Promise.all([
    Payment.countDocuments(filter),
    Payment.find(filter)
      .populate('customerId', 'fullName email mobileNumber isDeleted')
      .populate('roomId', 'roomNumber floorNumber roomType')
      .sort({ dueDate: 1, billingYear: -1, billingMonth: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Payment.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalPendingAmount: { $sum: '$pendingAmount' },
          totalExpectedAmount: { $sum: '$roomFee' },
          totalPaidSoFar: { $sum: '$amountPaid' },
          overdueCount: {
            $sum: { $cond: [{ $lt: ['$dueDate', new Date()] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const now = new Date();
  const enriched = payments.map((p) => ({
    ...p,
    isOverdue: new Date(p.dueDate) < now,
  }));

  const stats = summaryAgg[0] || {
    totalPendingAmount: 0,
    totalExpectedAmount: 0,
    totalPaidSoFar: 0,
    overdueCount: 0,
  };

  return sendSuccess(res, {
    message: 'Pending payments retrieved',
    data: {
      payments: enriched,
      summary: stats,
    },
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

export const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate('customerId', 'fullName email mobileNumber emergencyContact assignedRoomNumber isDeleted')
    .populate('roomId', 'roomNumber floorNumber roomType monthlyFee')
    .lean();

  if (!payment) {
    throw new AppError('Payment record not found', 404);
  }

  return sendSuccess(res, {
    message: 'Payment details retrieved',
    data: {
      payment: {
        ...payment,
        isOverdue: payment.paymentStatus !== 'Paid' && new Date(payment.dueDate) < new Date(),
      },
    },
  });
});

export const recordPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { amount, paymentMethod, paymentDate, reference, notes } = req.body;

  const updated = await runWithTransaction(async (session) => {
    const payment = await Payment.findById(id).session(session);
    if (!payment) {
      throw new AppError('Payment bill not found', 404);
    }

    if (payment.paymentStatus === 'Paid' || payment.pendingAmount <= 0) {
      throw new AppError('This bill is already fully paid', 400);
    }

    const payAmount = Number(Number(amount).toFixed(2));
    if (payAmount > payment.pendingAmount) {
      throw new AppError(
        `Payment amount (₹${payAmount}) exceeds pending balance (₹${payment.pendingAmount})`,
        400
      );
    }

    const paidAt = paymentDate ? new Date(paymentDate) : new Date();

    payment.transactions.push({
      amount: payAmount,
      paidAt,
      paymentMethod: paymentMethod || 'UPI',
      reference: reference || '',
      notes: notes || '',
      recordedBy: req.user._id,
    });

    payment.amountPaid = Number((payment.amountPaid + payAmount).toFixed(2));
    payment.paymentDate = paidAt;

    await payment.save({ session });
    return payment;
  });

  const populated = await Payment.findById(updated._id)
    .populate('customerId', 'fullName email mobileNumber')
    .populate('roomId', 'roomNumber floorNumber roomType')
    .lean();

  return sendSuccess(res, {
    message: `Recorded ₹${amount} payment. Remaining pending amount: ₹${populated.pendingAmount}`,
    data: { payment: populated },
  });
});
