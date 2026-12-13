import { User } from '../models/User.js';
import { Room } from '../models/Room.js';
import { Payment } from '../models/Payment.js';
import { asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [
    totalCustomers,
    rooms,
    allPayments,
    activeAssignedCustomers,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer', isDeleted: false }),
    Room.find().sort({ floorNumber: 1, roomNumber: 1 }).lean(),
    Payment.find().lean(),
    User.find({ role: 'customer', isDeleted: false, assignedRoom: { $ne: null } })
      .populate('assignedRoom', 'monthlyFee')
      .lean(),
  ]);

  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter((r) => r.occupiedBeds > 0).length;
  const availableRooms = rooms.filter(
    (r) => r.status !== 'Maintenance' && r.availableBeds > 0
  ).length;
  const totalBeds = rooms.reduce((sum, r) => sum + r.capacity, 0);
  const occupiedBeds = rooms.reduce((sum, r) => sum + r.occupiedBeds, 0);
  const availableBeds = rooms.reduce((sum, r) => sum + r.availableBeds, 0);

  // Current month bills + projected revenue from assigned customers without bill yet
  const currentMonthPayments = allPayments.filter(
    (p) => p.billingMonth === currentMonth && p.billingYear === currentYear
  );
  const billedCustomerIds = new Set(
    currentMonthPayments.map((p) => p.customerId.toString())
  );

  const unbilledExpected = activeAssignedCustomers.reduce((sum, c) => {
    if (billedCustomerIds.has(c._id.toString())) return sum;
    return sum + (c.assignedRoom?.monthlyFee || 0);
  }, 0);

  const billedExpected = currentMonthPayments.reduce((sum, p) => sum + p.roomFee, 0);
  const totalMonthlyExpectedRevenue = billedExpected + unbilledExpected;

  const totalFeesCollected = allPayments.reduce((sum, p) => sum + p.amountPaid, 0);
  const currentMonthCollected = currentMonthPayments.reduce((sum, p) => sum + p.amountPaid, 0);
  const totalPendingFees = allPayments.reduce((sum, p) => sum + p.pendingAmount, 0);

  const customersWithPendingSet = new Set(
    allPayments
      .filter((p) => p.pendingAmount > 0)
      .map((p) => p.customerId.toString())
  );

  // Build 6-month trend for Monthly Fee Collection chart
  const monthlySeries = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(currentYear, currentMonth - 1 - i, 1);
    const m = d.getMonth() + 1;
    const y = d.getFullYear();
    const monthBills = allPayments.filter(
      (p) => p.billingMonth === m && p.billingYear === y
    );
    const expected = monthBills.reduce((s, p) => s + p.roomFee, 0);
    const collected = monthBills.reduce((s, p) => s + p.amountPaid, 0);
    const pending = monthBills.reduce((s, p) => s + p.pendingAmount, 0);

    monthlySeries.push({
      label: `${MONTH_NAMES[m - 1]} ${String(y).slice(-2)}`,
      month: m,
      year: y,
      expected,
      collected,
      pending,
    });
  }

  // Paid vs Pending Breakdown
  const paidBillsCount = allPayments.filter((p) => p.paymentStatus === 'Paid').length;
  const partialBillsCount = allPayments.filter((p) => p.paymentStatus === 'Partially Paid').length;
  const pendingBillsCount = allPayments.filter((p) => p.paymentStatus === 'Pending').length;

  const paidVsPending = [
    { name: 'Collected', value: totalFeesCollected, count: paidBillsCount },
    { name: 'Pending', value: totalPendingFees, count: pendingBillsCount + partialBillsCount },
  ];

  // Room Occupancy Statistics (by status and by floor)
  const statusCounts = {
    Available: 0,
    'Partially Occupied': 0,
    Full: 0,
    Maintenance: 0,
  };
  const floorMap = new Map();

  for (const r of rooms) {
    statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
    if (!floorMap.has(r.floorNumber)) {
      floorMap.set(r.floorNumber, {
        floor: `Floor ${r.floorNumber}`,
        floorNumber: r.floorNumber,
        occupiedBeds: 0,
        availableBeds: 0,
        capacity: 0,
        roomsCount: 0,
      });
    }
    const f = floorMap.get(r.floorNumber);
    f.occupiedBeds += r.occupiedBeds;
    f.availableBeds += r.availableBeds;
    f.capacity += r.capacity;
    f.roomsCount += 1;
  }

  const roomStatusStats = Object.entries(statusCounts).map(([status, count]) => ({
    status,
    count,
  }));
  const floorOccupancyStats = Array.from(floorMap.values()).sort(
    (a, b) => a.floorNumber - b.floorNumber
  );

  return sendSuccess(res, {
    message: 'Admin dashboard statistics loaded',
    data: {
      cards: {
        totalCustomers,
        totalRooms,
        occupiedRooms,
        availableRooms,
        totalBeds,
        occupiedBeds,
        availableBeds,
        totalMonthlyExpectedRevenue,
        totalFeesCollected,
        currentMonthCollected,
        totalPendingFees,
        customersWithPendingFees: customersWithPendingSet.size,
      },
      charts: {
        monthlyCollection: monthlySeries,
        paidVsPending,
        roomStatusStats,
        floorOccupancyStats,
        billCounts: {
          paid: paidBillsCount,
          partiallyPaid: partialBillsCount,
          pending: pendingBillsCount,
        },
      },
      currentPeriod: {
        month: currentMonth,
        year: currentYear,
      },
    },
  });
});
