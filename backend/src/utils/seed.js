import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Room, computeRoomState } from '../models/Room.js';
import { Payment } from '../models/Payment.js';
import { FeeHistory } from '../models/FeeHistory.js';
import { ensureEnvAdminUser } from '../controllers/authController.js';

const seedDatabase = async () => {
  await connectDB(env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  await Promise.all([
    User.deleteMany({ role: 'customer' }),
    Room.deleteMany({}),
    Payment.deleteMany({}),
    FeeHistory.deleteMany({}),
  ]);

  const admin = await ensureEnvAdminUser();

  const roomDefs = [
    // Floor 1
    { roomNumber: '101', floorNumber: 1, roomType: 'Single', capacity: 1, monthlyFee: 8500, amenities: ['AC', 'WiFi', 'Attached Bath', 'Study Desk'] },
    { roomNumber: '102', floorNumber: 1, roomType: 'Double', capacity: 2, monthlyFee: 6000, amenities: ['WiFi', 'Attached Bath', 'Wardrobe'] },
    { roomNumber: '103', floorNumber: 1, roomType: 'Triple', capacity: 3, monthlyFee: 5000, amenities: ['WiFi', 'Wardrobe', 'Balcony'] },
    { roomNumber: '104', floorNumber: 1, roomType: 'Double', capacity: 2, monthlyFee: 6500, status: 'Maintenance', amenities: ['AC', 'WiFi', 'Balcony'] },
    // Floor 2
    { roomNumber: '201', floorNumber: 2, roomType: 'Suite', capacity: 1, monthlyFee: 10500, amenities: ['AC', 'WiFi', 'Mini Fridge', 'Balcony', 'Attached Bath'] },
    { roomNumber: '202', floorNumber: 2, roomType: 'Double', capacity: 2, monthlyFee: 6500, amenities: ['AC', 'WiFi', 'Wardrobe'] },
    { roomNumber: '203', floorNumber: 2, roomType: 'Triple', capacity: 3, monthlyFee: 5200, amenities: ['WiFi', 'Study Desk', 'Wardrobe'] },
    { roomNumber: '204', floorNumber: 2, roomType: 'Four Sharing', capacity: 4, monthlyFee: 4500, amenities: ['WiFi', 'Lockers'] },
    // Floor 3
    { roomNumber: '301', floorNumber: 3, roomType: 'Single', capacity: 1, monthlyFee: 9000, amenities: ['AC', 'WiFi', 'Balcony', 'Attached Bath'] },
    { roomNumber: '302', floorNumber: 3, roomType: 'Double', capacity: 2, monthlyFee: 6800, amenities: ['AC', 'WiFi', 'Balcony'] },
    { roomNumber: '303', floorNumber: 3, roomType: 'Triple', capacity: 3, monthlyFee: 5500, amenities: ['WiFi', 'Wardrobe'] },
    { roomNumber: '304', floorNumber: 3, roomType: 'Double', capacity: 2, monthlyFee: 6200, amenities: ['WiFi', 'Attached Bath'] },
  ];

  const rooms = await Room.insertMany(
    roomDefs.map((r) => ({
      ...r,
      occupiedBeds: 0,
      availableBeds: r.capacity,
      status: r.status || 'Available',
    }))
  );

  const roomByNum = new Map(rooms.map((r) => [r.roomNumber, r]));

  const customerDefs = [
    { fullName: 'Aarav Sharma', email: 'aarav@resident.com', username: 'aarav', mobileNumber: '9876543210', address: 'Jaipur, Rajasthan', emergencyContact: 'Rajesh Sharma - 9876500001', room: '101', monthsAgo: 3 },
    { fullName: 'Priya Nair', email: 'priya@resident.com', username: 'priya', mobileNumber: '9876543211', address: 'Kochi, Kerala', emergencyContact: 'Meera Nair - 9876500002', room: '102', monthsAgo: 4 },
    { fullName: 'Rohan Verma', email: 'rohan@resident.com', username: 'rohan', mobileNumber: '9876543212', address: 'Lucknow, UP', emergencyContact: 'Suresh Verma - 9876500003', room: '103', monthsAgo: 2 },
    { fullName: 'Sneha Kulkarni', email: 'sneha@resident.com', username: 'sneha', mobileNumber: '9876543213', address: 'Pune, Maharashtra', emergencyContact: 'Anil Kulkarni - 9876500004', room: '103', monthsAgo: 2 },
    { fullName: 'Vikram Patel', email: 'vikram@resident.com', username: 'vikram', mobileNumber: '9876543214', address: 'Ahmedabad, Gujarat', emergencyContact: 'Kiran Patel - 9876500005', room: '201', monthsAgo: 5 },
    { fullName: 'Ananya Iyer', email: 'ananya@resident.com', username: 'ananya', mobileNumber: '9876543215', address: 'Chennai, TN', emergencyContact: 'Subramanian Iyer - 9876500006', room: '202', monthsAgo: 3 },
    { fullName: 'Karthik Reddy', email: 'karthik@resident.com', username: 'karthik', mobileNumber: '9876543216', address: 'Hyderabad, Telangana', emergencyContact: 'Prakash Reddy - 9876500007', room: '202', monthsAgo: 3 },
    { fullName: 'Devika Menon', email: 'devika@resident.com', username: 'devika', mobileNumber: '9876543217', address: 'Thrissur, Kerala', emergencyContact: 'Lakshmi Menon - 9876500008', room: '203', monthsAgo: 1 },
    { fullName: 'Siddharth Joshi', email: 'siddharth@resident.com', username: 'siddharth', mobileNumber: '9876543218', address: 'Indore, MP', emergencyContact: 'Mahesh Joshi - 9876500009', room: '204', monthsAgo: 4 },
    { fullName: 'Neha Gupta', email: 'neha@resident.com', username: 'neha', mobileNumber: '9876543219', address: 'Delhi NCR', emergencyContact: 'Rakesh Gupta - 9876500010', room: '302', monthsAgo: 2 },
  ];

  const createdCustomers = [];
  for (const def of customerDefs) {
    const room = roomByNum.get(def.room);
    room.occupiedBeds += 1;
    const state = computeRoomState(room.capacity, room.occupiedBeds, room.status);
    room.availableBeds = state.availableBeds;
    room.status = state.status;
    await room.save();

    const joinDate = new Date();
    joinDate.setMonth(joinDate.getMonth() - def.monthsAgo);

    const customer = await User.create({
      role: 'customer',
      fullName: def.fullName,
      email: def.email,
      username: def.username,
      mobileNumber: def.mobileNumber,
      address: def.address,
      emergencyContact: def.emergencyContact,
      joinDate,
      assignedRoom: room._id,
      assignedRoomNumber: room.roomNumber,
      password: 'Password@123',
    });
    createdCustomers.push({ customer, room });
  }

  // Fee Change History examples
  const room102 = roomByNum.get('102');
  const room202 = roomByNum.get('202');
  const room301 = roomByNum.get('301');

  await FeeHistory.insertMany([
    {
      roomId: room102._id,
      roomNumber: '102',
      oldFee: 5500,
      newFee: 6000,
      updatedDate: new Date(Date.now() - 45 * 86400000),
      updatedBy: admin._id,
      updatedByName: `${admin.fullName} (${admin.email})`,
      reason: 'High-speed fiber WiFi & new study furniture upgrade',
    },
    {
      roomId: room202._id,
      roomNumber: '202',
      oldFee: 6000,
      newFee: 6500,
      updatedDate: new Date(Date.now() - 25 * 86400000),
      updatedBy: admin._id,
      updatedByName: `${admin.fullName} (${admin.email})`,
      reason: 'Split AC servicing and annual tariff revision',
    },
    {
      roomId: room301._id,
      roomNumber: '301',
      oldFee: 8500,
      newFee: 9000,
      updatedDate: new Date(Date.now() - 10 * 86400000),
      updatedBy: admin._id,
      updatedByName: `${admin.fullName} (${admin.email})`,
      reason: 'Terrace lounge access included',
    },
  ]);

  // Generate 3 months of bills (prev 2 months + current month) with realistic Paid, Partial, Pending, Overdue states
  const now = new Date();
  for (const { customer, room } of createdCustomers) {
    for (let offset = 2; offset >= 0; offset -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const billingMonth = d.getMonth() + 1;
      const billingYear = d.getFullYear();
      const dueDate = new Date(Date.UTC(billingYear, billingMonth - 1, 5, 23, 59, 59));

      // Historical bill retains old fee for room102 two months ago
      const feeForMonth =
        room.roomNumber === '102' && offset === 2 ? 5500 : room.monthlyFee;

      let amountPaid = feeForMonth;
      const transactions = [];

      if (offset === 0) {
        // Current month: mix of Paid, Partially Paid, Pending
        const idx = createdCustomers.findIndex((c) => c.customer._id.equals(customer._id));
        if (idx % 3 === 0) {
          amountPaid = feeForMonth;
        } else if (idx % 3 === 1) {
          amountPaid = Math.round(feeForMonth * 0.5);
        } else {
          amountPaid = 0;
        }
      } else if (offset === 1 && customer.username === 'rohan') {
        // One overdue prior month bill
        amountPaid = Math.round(feeForMonth * 0.4);
      }

      if (amountPaid > 0) {
        transactions.push({
          amount: amountPaid,
          paidAt: new Date(Date.UTC(billingYear, billingMonth - 1, 4, 10, 30, 0)),
          paymentMethod: 'UPI',
          reference: `UPI-${billingYear}${billingMonth}-${customer.username.toUpperCase()}`,
          notes: amountPaid === feeForMonth ? 'Full monthly rent' : 'Partial advance payment',
          recordedBy: admin._id,
        });
      }

      await Payment.create({
        customerId: customer._id,
        customerSnapshot: {
          fullName: customer.fullName,
          email: customer.email,
          mobileNumber: customer.mobileNumber,
        },
        roomId: room._id,
        roomNumber: room.roomNumber,
        billingMonth,
        billingYear,
        roomFee: feeForMonth,
        amountPaid,
        pendingAmount: Math.max(0, feeForMonth - amountPaid),
        paymentDate: amountPaid > 0 ? transactions[0].paidAt : null,
        dueDate,
        transactions,
      });
    }
  }

  console.log('Seed completed successfully!');
  console.log(`Admin login: ${env.ADMIN_EMAIL} / ${env.ADMIN_PASSWORD}`);
  console.log('Sample Customer login: aarav@resident.com (or username: aarav) / Password@123');
  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
