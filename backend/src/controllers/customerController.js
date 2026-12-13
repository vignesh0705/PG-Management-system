import { User } from '../models/User.js';
import { Payment } from '../models/Payment.js';
import { runWithTransaction } from '../config/db.js';
import { reassignCustomerRoom, releaseRoomBed } from '../services/occupancyService.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getCustomers = asyncHandler(async (req, res) => {
  const { search = '', roomId = '', paymentStatus = '', page = 1, limit = 15 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));

  const filter = {
    role: 'customer',
    isDeleted: false,
  };

  if (roomId) {
    filter.assignedRoom = roomId === 'unassigned' ? null : roomId;
  }

  if (search.trim()) {
    const q = search.trim();
    filter.$or = [
      { fullName: { $regex: q, $options: 'i' } },
      { mobileNumber: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
      { assignedRoomNumber: { $regex: q, $options: 'i' } },
    ];
  }

  const allMatched = await User.find(filter)
    .populate('assignedRoom', 'roomNumber floorNumber roomType monthlyFee capacity occupiedBeds status')
    .sort({ createdAt: -1 })
    .lean();

  const customerIds = allMatched.map((c) => c._id);
  const payments = await Payment.find({ customerId: { $in: customerIds } })
    .sort({ billingYear: -1, billingMonth: -1 })
    .lean();

  const summaryByCustomer = new Map();
  for (const p of payments) {
    const key = p.customerId.toString();
    if (!summaryByCustomer.has(key)) {
      summaryByCustomer.set(key, {
        totalPending: 0,
        totalPaid: 0,
        unpaidMonths: 0,
        latestPayment: p,
      });
    }
    const entry = summaryByCustomer.get(key);
    entry.totalPending += p.pendingAmount;
    entry.totalPaid += p.amountPaid;
    if (p.paymentStatus !== 'Paid') {
      entry.unpaidMonths += 1;
    }
  }

  let enriched = allMatched.map((c) => {
    const stats = summaryByCustomer.get(c._id.toString()) || {
      totalPending: 0,
      totalPaid: 0,
      unpaidMonths: 0,
      latestPayment: null,
    };
    return {
      ...c,
      paymentSummary: stats,
    };
  });

  if (paymentStatus && paymentStatus !== 'All') {
    if (paymentStatus === 'HasPending') {
      enriched = enriched.filter((c) => c.paymentSummary.totalPending > 0);
    } else {
      enriched = enriched.filter(
        (c) => c.paymentSummary.latestPayment?.paymentStatus === paymentStatus
      );
    }
  }

  const total = enriched.length;
  const start = (pageNum - 1) * limitNum;
  const paginated = enriched.slice(start, start + limitNum);

  return sendSuccess(res, {
    message: 'Customers retrieved successfully',
    data: { customers: paginated },
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

export const getCustomerById = asyncHandler(async (req, res) => {
  const customer = await User.findOne({
    _id: req.params.id,
    role: 'customer',
    isDeleted: false,
  })
    .populate('assignedRoom', 'roomNumber floorNumber roomType monthlyFee capacity occupiedBeds availableBeds status')
    .lean();

  if (!customer) {
    throw new AppError('Customer not found', 404);
  }

  const payments = await Payment.find({ customerId: customer._id })
    .populate('roomId', 'roomNumber floorNumber roomType')
    .sort({ billingYear: -1, billingMonth: -1 })
    .lean();

  const totalPending = payments.reduce((sum, p) => sum + p.pendingAmount, 0);
  const totalPaid = payments.reduce((sum, p) => sum + p.amountPaid, 0);

  return sendSuccess(res, {
    message: 'Customer details retrieved',
    data: {
      customer,
      payments,
      summary: {
        totalPending,
        totalPaid,
        totalBills: payments.length,
        pendingBillsCount: payments.filter((p) => p.paymentStatus !== 'Paid').length,
      },
    },
  });
});

export const createCustomer = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    username,
    mobileNumber,
    address,
    emergencyContact,
    joinDate,
    assignedRoomId,
    password,
  } = req.body;

  const normalizedEmail = email.toLowerCase().trim();
  const normalizedUsername = username?.trim() ? username.toLowerCase().trim() : undefined;

  const existingEmail = await User.findOne({ email: normalizedEmail, isDeleted: false });
  if (existingEmail) {
    throw new AppError('A customer with this email already exists', 409);
  }

  if (normalizedUsername) {
    const existingUsername = await User.findOne({ username: normalizedUsername, isDeleted: false });
    if (existingUsername) {
      throw new AppError('This username is already taken', 409);
    }
  }

  const customer = await runWithTransaction(async (session) => {
    const newCustomer = new User({
      role: 'customer',
      fullName,
      email: normalizedEmail,
      username: normalizedUsername,
      mobileNumber,
      address: address || '',
      emergencyContact: emergencyContact || '',
      joinDate: joinDate ? new Date(joinDate) : new Date(),
      password,
    });

    if (assignedRoomId) {
      await reassignCustomerRoom(newCustomer, assignedRoomId, session);
    }

    await newCustomer.save({ session });
    return newCustomer;
  });

  const populated = await User.findById(customer._id)
    .populate('assignedRoom', 'roomNumber floorNumber roomType monthlyFee capacity occupiedBeds status')
    .lean();

  return sendSuccess(res, {
    statusCode: 201,
    message: `Customer ${populated.fullName} created successfully`,
    data: { customer: populated },
  });
});

export const updateCustomer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const updated = await runWithTransaction(async (session) => {
    const customer = await User.findOne({
      _id: id,
      role: 'customer',
      isDeleted: false,
    })
      .select('+password')
      .session(session);

    if (!customer) {
      throw new AppError('Customer not found', 404);
    }

    if (updates.email) {
      const normalizedEmail = updates.email.toLowerCase().trim();
      if (normalizedEmail !== customer.email) {
        const dup = await User.findOne({
          email: normalizedEmail,
          isDeleted: false,
          _id: { $ne: customer._id },
        }).session(session);
        if (dup) throw new AppError('Another active account already uses this email', 409);
        customer.email = normalizedEmail;
      }
    }

    if (updates.username !== undefined) {
      const normalizedUsername = updates.username?.trim() ? updates.username.toLowerCase().trim() : undefined;
      if (normalizedUsername && normalizedUsername !== customer.username) {
        const dup = await User.findOne({
          username: normalizedUsername,
          isDeleted: false,
          _id: { $ne: customer._id },
        }).session(session);
        if (dup) throw new AppError('Username is already taken', 409);
      }
      customer.username = normalizedUsername;
    }

    if (updates.fullName !== undefined) customer.fullName = updates.fullName;
    if (updates.mobileNumber !== undefined) customer.mobileNumber = updates.mobileNumber;
    if (updates.address !== undefined) customer.address = updates.address;
    if (updates.emergencyContact !== undefined) customer.emergencyContact = updates.emergencyContact;
    if (updates.joinDate !== undefined) customer.joinDate = new Date(updates.joinDate);
    if (updates.password && updates.password.trim().length >= 6) {
      customer.password = updates.password;
    }

    if (updates.assignedRoomId !== undefined) {
      await reassignCustomerRoom(customer, updates.assignedRoomId, session);
    }

    await customer.save({ session });
    return customer;
  });

  const populated = await User.findById(updated._id)
    .populate('assignedRoom', 'roomNumber floorNumber roomType monthlyFee capacity occupiedBeds status')
    .lean();

  return sendSuccess(res, {
    message: `Customer ${populated.fullName} updated successfully`,
    data: { customer: populated },
  });
});

export const assignCustomerRoom = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { roomId } = req.body;

  const updated = await runWithTransaction(async (session) => {
    const customer = await User.findOne({
      _id: id,
      role: 'customer',
      isDeleted: false,
    }).session(session);

    if (!customer) {
      throw new AppError('Customer not found', 404);
    }

    await reassignCustomerRoom(customer, roomId, session);
    await customer.save({ session });
    return customer;
  });

  const populated = await User.findById(updated._id)
    .populate('assignedRoom', 'roomNumber floorNumber roomType monthlyFee capacity occupiedBeds status')
    .lean();

  return sendSuccess(res, {
    message: populated.assignedRoom
      ? `${populated.fullName} assigned to Room ${populated.assignedRoom.roomNumber}. Future bills will use ₹${populated.assignedRoom.monthlyFee}/month.`
      : `${populated.fullName} unassigned from room`,
    data: { customer: populated },
  });
});

export const deleteCustomer = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await runWithTransaction(async (session) => {
    const customer = await User.findOne({
      _id: id,
      role: 'customer',
      isDeleted: false,
    }).session(session);

    if (!customer) {
      throw new AppError('Customer not found', 404);
    }

    // Free room occupancy if assigned
    if (customer.assignedRoom) {
      await releaseRoomBed(customer.assignedRoom, session);
    }

    // Preserve financial records! Soft-delete user so Payment history stays intact and auditable
    customer.assignedRoom = null;
    customer.assignedRoomNumber = null;
    customer.isActive = false;
    customer.isDeleted = true;
    customer.deletedAt = new Date();
    await customer.save({ session });

    const paymentCount = await Payment.countDocuments({ customerId: customer._id }).session(session);
    return { fullName: customer.fullName, preservedPaymentsCount: paymentCount };
  });

  return sendSuccess(res, {
    message: `Customer ${result.fullName} deleted and room bed freed. ${result.preservedPaymentsCount} financial record(s) preserved.`,
    data: result,
  });
});

// ======================== CUSTOMER SELF-PORTAL ENDPOINTS ========================

export const getMyDashboard = asyncHandler(async (req, res) => {
  const customerId = req.user._id;
  const customer = await User.findById(customerId)
    .populate('assignedRoom', 'roomNumber floorNumber roomType monthlyFee capacity occupiedBeds availableBeds status amenities')
    .lean();

  const payments = await Payment.find({ customerId })
    .populate('roomId', 'roomNumber floorNumber roomType')
    .sort({ billingYear: -1, billingMonth: -1 })
    .lean();

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const currentMonthBill =
    payments.find(
      (p) => p.billingMonth === currentMonth && p.billingYear === currentYear
    ) || null;

  const pendingBills = payments.filter((p) => p.paymentStatus !== 'Paid');
  const totalOutstandingBalance = pendingBills.reduce((sum, p) => sum + p.pendingAmount, 0);
  const totalPaid = payments.reduce((sum, p) => sum + p.amountPaid, 0);

  // Next due date: earliest unpaid bill's dueDate, or 5th of next month
  const sortedPendingByDue = [...pendingBills].sort(
    (a, b) => new Date(a.dueDate) - new Date(b.dueDate)
  );
  const nextPaymentDueDate = sortedPendingByDue[0]?.dueDate || null;

  return sendSuccess(res, {
    message: 'Customer dashboard loaded',
    data: {
      customer: {
        _id: customer._id,
        fullName: customer.fullName,
        email: customer.email,
        username: customer.username || null,
        mobileNumber: customer.mobileNumber,
        address: customer.address,
        emergencyContact: customer.emergencyContact,
        joinDate: customer.joinDate,
        assignedRoom: customer.assignedRoom,
      },
      summary: {
        roomNumber: customer.assignedRoom?.roomNumber || 'Unassigned',
        floorNumber: customer.assignedRoom?.floorNumber ?? null,
        monthlyRoomFee: customer.assignedRoom?.monthlyFee ?? 0,
        currentMonthStatus: currentMonthBill?.paymentStatus || 'No Bill Generated',
        currentMonthPending: currentMonthBill?.pendingAmount ?? 0,
        nextPaymentDueDate,
        totalOutstandingBalance,
        totalPaid,
        paidMonthsCount: payments.filter((p) => p.paymentStatus === 'Paid').length,
        pendingMonthsCount: pendingBills.length,
      },
      recentPayments: payments.slice(0, 6),
    },
  });
});

export const getMyProfile = asyncHandler(async (req, res) => {
  const customer = await User.findById(req.user._id)
    .populate('assignedRoom', 'roomNumber floorNumber roomType monthlyFee capacity occupiedBeds availableBeds status amenities notes')
    .lean();

  return sendSuccess(res, {
    message: 'Customer profile retrieved',
    data: { customer },
  });
});

export const getMyPayments = asyncHandler(async (req, res) => {
  const { status, year } = req.query;
  const filter = { customerId: req.user._id };

  if (status && status !== 'All') {
    filter.paymentStatus = status;
  }
  if (year) {
    filter.billingYear = Number(year);
  }

  const payments = await Payment.find(filter)
    .populate('roomId', 'roomNumber floorNumber roomType')
    .sort({ billingYear: -1, billingMonth: -1 })
    .lean();

  const totalOutstanding = payments.reduce((sum, p) => sum + p.pendingAmount, 0);
  const totalPaid = payments.reduce((sum, p) => sum + p.amountPaid, 0);

  return sendSuccess(res, {
    message: 'Customer payment history retrieved',
    data: {
      payments,
      summary: {
        totalOutstanding,
        totalPaid,
        totalBills: payments.length,
      },
    },
  });
});
