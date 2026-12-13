import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';

export const signAuthToken = (user) =>
  jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );

export const setAuthCookie = (res, token) => {
  const isProd = env.NODE_ENV === 'production';
  res.cookie('token', token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
};

export const clearAuthCookie = (res) => {
  const isProd = env.NODE_ENV === 'production';
  res.clearCookie('token', {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  });
};

export const protect = asyncHandler(async (req, _res, next) => {
  let token = req.cookies?.token;

  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const decoded = jwt.verify(token, env.JWT_SECRET);
  const user = await User.findOne({
    _id: decoded.id,
    isDeleted: false,
    isActive: true,
  }).populate('assignedRoom', 'roomNumber floorNumber roomType monthlyFee capacity occupiedBeds availableBeds status amenities');

  if (!user) {
    throw new AppError('User account no longer exists or is inactive.', 401);
  }

  req.user = user;
  next();
});

export const requireAdmin = (req, _res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Access denied. Administrator privileges required.', 403));
  }
  return next();
};

export const requireCustomer = (req, _res, next) => {
  if (!req.user || req.user.role !== 'customer') {
    return next(new AppError('Access denied. Customer portal access only.', 403));
  }
  return next();
};
