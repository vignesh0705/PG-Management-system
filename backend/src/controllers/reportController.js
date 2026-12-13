import { Payment } from '../models/Payment.js';
import { Room } from '../models/Room.js';
import { User } from '../models/User.js';
import { FeeHistory } from '../models/FeeHistory.js';
import { asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const getReportsOverview = asyncHandler(async (req, res) => {
  const { month, year } = req.query;

  const paymentFilter = {};
  if (month) paymentFilter.billingMonth = Number(month);
  if (year) paymentFilter.billingYear = Number(year);

  const [payments, rooms, customers, feeHistory] = await Promise.all([
    Payment.find(paymentFilter)
      .populate('customerId', 'fullName email mobileNumber isDeleted')
      .populate('roomId', 'roomNumber floorNumber roomType')
      .sort({ billingYear: -1, billingMonth: -1, createdAt: -1 })
      .lean(),
    Room.find().sort({ floorNumber: 1, roomNumber: 1 }).lean(),
    User.find({ role: 'customer', isDeleted: false })
      .populate('assignedRoom', 'roomNumber floorNumber monthlyFee')
      .sort({ fullName: 1 })
      .lean(),
    FeeHistory.find().sort({ updatedDate: -1 }).lean(),
  ]);

  // 1. Monthly Revenue & Collection Breakdown
  const monthlyMap = new Map();
  for (const p of payments) {
    const key = `${p.billingYear}-${String(p.billingMonth).padStart(2, '0')}`;
    if (!monthlyMap.has(key)) {
      monthlyMap.set(key, {
        key,
        month: p.billingMonth,
        year: p.billingYear,
        period: `${MONTH_NAMES[p.billingMonth - 1]} ${p.billingYear}`,
        totalBilled: 0,
        collected: 0,
        pending: 0,
        billsCount: 0,
        paidBills: 0,
      });
    }
    const entry = monthlyMap.get(key);
    entry.totalBilled += p.roomFee;
    entry.collected += p.amountPaid;
    entry.pending += p.pendingAmount;
    entry.billsCount += 1;
    if (p.paymentStatus === 'Paid') entry.paidBills += 1;
  }

  const monthlyCollectionReport = Array.from(monthlyMap.values()).sort((a, b) =>
    a.year !== b.year ? b.year - a.year : b.month - a.month
  );

  // 2. Total Pending Payments Report
  const now = new Date();
  const pendingPaymentsReport = payments
    .filter((p) => p.paymentStatus !== 'Paid')
    .map((p) => ({
      _id: p._id,
      customerName: p.customerId?.fullName || p.customerSnapshot?.fullName || 'Archived Customer',
      mobileNumber: p.customerId?.mobileNumber || p.customerSnapshot?.mobileNumber || '',
      roomNumber: p.roomNumber,
      period: `${MONTH_NAMES[p.billingMonth - 1]} ${p.billingYear}`,
      roomFee: p.roomFee,
      amountPaid: p.amountPaid,
      pendingAmount: p.pendingAmount,
      dueDate: p.dueDate,
      paymentStatus: p.paymentStatus,
      isOverdue: new Date(p.dueDate) < now,
    }));

  // 3. Customer Payment Reports
  const custPayMap = new Map();
  for (const c of customers) {
    custPayMap.set(c._id.toString(), {
      customerId: c._id,
      fullName: c.fullName,
      email: c.email,
      mobileNumber: c.mobileNumber,
      roomNumber: c.assignedRoom?.roomNumber || 'Unassigned',
      monthlyFee: c.assignedRoom?.monthlyFee || 0,
      totalBilled: 0,
      totalPaid: 0,
      totalPending: 0,
      billsCount: 0,
      paidBills: 0,
    });
  }

  for (const p of payments) {
    const cid = (p.customerId?._id || p.customerId).toString();
    if (!custPayMap.has(cid)) {
      custPayMap.set(cid, {
        customerId: cid,
        fullName: `${p.customerSnapshot?.fullName || 'Deleted Customer'} (Archived)`,
        email: p.customerSnapshot?.email || '',
        mobileNumber: p.customerSnapshot?.mobileNumber || '',
        roomNumber: p.roomNumber,
        monthlyFee: p.roomFee,
        totalBilled: 0,
        totalPaid: 0,
        totalPending: 0,
        billsCount: 0,
        paidBills: 0,
      });
    }
    const row = custPayMap.get(cid);
    row.totalBilled += p.roomFee;
    row.totalPaid += p.amountPaid;
    row.totalPending += p.pendingAmount;
    row.billsCount += 1;
    if (p.paymentStatus === 'Paid') row.paidBills += 1;
  }

  const customerPaymentReport = Array.from(custPayMap.values());

  // 4. Room Occupancy Reports
  const roomOccupancyReport = rooms.map((r) => ({
    _id: r._id,
    roomNumber: r.roomNumber,
    floorNumber: r.floorNumber,
    roomType: r.roomType,
    capacity: r.capacity,
    occupiedBeds: r.occupiedBeds,
    availableBeds: r.availableBeds,
    occupancyRate: r.capacity > 0 ? Math.round((r.occupiedBeds / r.capacity) * 100) : 0,
    monthlyFee: r.monthlyFee,
    potentialMonthlyRevenue: r.occupiedBeds * r.monthlyFee,
    status: r.status,
  }));

  const totals = {
    totalRevenueBilled: payments.reduce((s, p) => s + p.roomFee, 0),
    totalCollected: payments.reduce((s, p) => s + p.amountPaid, 0),
    totalPending: payments.reduce((s, p) => s + p.pendingAmount, 0),
    totalRooms: rooms.length,
    totalBeds: rooms.reduce((s, r) => s + r.capacity, 0),
    occupiedBeds: rooms.reduce((s, r) => s + r.occupiedBeds, 0),
    feeChangesCount: feeHistory.length,
  };

  return sendSuccess(res, {
    message: 'Reports generated successfully',
    data: {
      totals,
      monthlyCollectionReport,
      pendingPaymentsReport,
      customerPaymentReport,
      roomOccupancyReport,
      feeChangeHistory: feeHistory,
    },
  });
});
