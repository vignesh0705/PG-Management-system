import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { clearAuthCookie, setAuthCookie, signAuthToken } from '../middleware/authMiddleware.js';

const sanitizeUser = (user) => ({
  _id: user._id,
  role: user.role,
  fullName: user.fullName,
  email: user.email,
  username: user.username || null,
  mobileNumber: user.mobileNumber,
  address: user.address,
  emergencyContact: user.emergencyContact,
  joinDate: user.joinDate,
  assignedRoom: user.assignedRoom,
  assignedRoomNumber: user.assignedRoomNumber,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

export const ensureEnvAdminUser = async () => {
  let admin = await User.findOne({ role: 'admin', isDeleted: false }).select('+password');
  if (!admin) {
    admin = await User.create({
      role: 'admin',
      fullName: env.ADMIN_NAME,
      email: env.ADMIN_EMAIL,
      username: 'admin',
      password: env.ADMIN_PASSWORD,
      mobileNumber: '0000000000',
    });
  } else if (admin.email !== env.ADMIN_EMAIL || admin.fullName !== env.ADMIN_NAME) {
    admin.email = env.ADMIN_EMAIL;
    admin.fullName = env.ADMIN_NAME;
    await admin.save();
  }
  return admin;
};

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  if (normalizedEmail !== env.ADMIN_EMAIL || password !== env.ADMIN_PASSWORD) {
    throw new AppError('Invalid administrator email or password', 401);
  }

  const adminUser = await ensureEnvAdminUser();
  const token = signAuthToken(adminUser);
  setAuthCookie(res, token);

  return sendSuccess(res, {
    message: 'Admin login successful',
    data: {
      user: sanitizeUser(adminUser),
    },
  });
});

export const customerLogin = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  const normalized = identifier.toLowerCase().trim();

  const customer = await User.findOne({
    role: 'customer',
    isDeleted: false,
    isActive: true,
    $or: [{ email: normalized }, { username: normalized }],
  })
    .select('+password')
    .populate('assignedRoom', 'roomNumber floorNumber roomType monthlyFee capacity occupiedBeds availableBeds status amenities');

  if (!customer) {
    throw new AppError('Invalid credentials. Please check your email/username and password.', 401);
  }

  const isMatch = await customer.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid credentials. Please check your email/username and password.', 401);
  }

  const token = signAuthToken(customer);
  setAuthCookie(res, token);

  return sendSuccess(res, {
    message: 'Customer login successful',
    data: {
      user: sanitizeUser(customer),
    },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  return sendSuccess(res, {
    message: 'Logged out successfully',
    data: null,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Authenticated user retrieved',
    data: {
      user: sanitizeUser(req.user),
    },
  });
});

export const changeCustomerPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!user || user.role !== 'customer') {
    throw new AppError('Customer account not found', 404);
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect', 400);
  }

  user.password = newPassword;
  await user.save();

  return sendSuccess(res, {
    message: 'Password updated successfully',
    data: null,
  });
});
