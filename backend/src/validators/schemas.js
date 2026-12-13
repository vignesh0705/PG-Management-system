import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;
export const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid ID format');

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Valid admin email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const customerLoginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
});

export const createCustomerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required'),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username can only contain letters, numbers, dots, underscores, and hyphens')
    .optional()
    .or(z.literal('')),
  mobileNumber: z
    .string()
    .trim()
    .min(7, 'Valid mobile number is required')
    .max(20),
  address: z.string().trim().max(300).optional().default(''),
  emergencyContact: z.string().trim().max(120).optional().default(''),
  joinDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional(),
  assignedRoomId: objectIdSchema.nullable().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const updateCustomerSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().optional(),
  username: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Invalid username format')
    .optional()
    .or(z.literal(''))
    .nullable(),
  mobileNumber: z.string().trim().min(7).max(20).optional(),
  address: z.string().trim().max(300).optional(),
  emergencyContact: z.string().trim().max(120).optional(),
  joinDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional(),
  assignedRoomId: objectIdSchema.nullable().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').optional().or(z.literal('')),
});

export const assignRoomSchema = z.object({
  roomId: objectIdSchema.nullable(),
});

export const createRoomSchema = z.object({
  roomNumber: z.string().trim().min(1, 'Room number is required').max(20),
  floorNumber: z.coerce.number().int().min(0).max(50),
  roomType: z.enum(['Single', 'Double', 'Triple', 'Four Sharing', 'Suite']),
  capacity: z.coerce.number().int().min(1).max(20),
  monthlyFee: z.coerce.number().min(0, 'Monthly fee must be 0 or greater'),
  status: z.enum(['Available', 'Partially Occupied', 'Full', 'Maintenance']).optional(),
  amenities: z.array(z.string().trim()).optional(),
  notes: z.string().trim().max(500).optional().default(''),
});

export const updateRoomSchema = z.object({
  roomNumber: z.string().trim().min(1).max(20).optional(),
  floorNumber: z.coerce.number().int().min(0).max(50).optional(),
  roomType: z.enum(['Single', 'Double', 'Triple', 'Four Sharing', 'Suite']).optional(),
  capacity: z.coerce.number().int().min(1).max(20).optional(),
  monthlyFee: z.coerce.number().min(0).optional(),
  status: z.enum(['Available', 'Partially Occupied', 'Full', 'Maintenance']).optional(),
  amenities: z.array(z.string().trim()).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const updateRoomFeeSchema = z.object({
  monthlyFee: z.coerce.number().min(0, 'Monthly fee must be 0 or greater'),
  reason: z.string().trim().max(250).optional().default('Scheduled fee revision'),
});

export const generateBillsSchema = z.object({
  billingMonth: z.coerce.number().int().min(1).max(12),
  billingYear: z.coerce.number().int().min(2020).max(2100),
  dueDay: z.coerce.number().int().min(1).max(28).optional().default(5),
  customerIds: z.array(objectIdSchema).optional(),
});

export const recordPaymentSchema = z.object({
  amount: z.coerce.number().positive('Payment amount must be greater than zero'),
  paymentMethod: z.enum(['Cash', 'UPI', 'Bank Transfer', 'Card', 'Other']).optional().default('UPI'),
  paymentDate: z.string().optional(),
  reference: z.string().trim().max(100).optional().default(''),
  notes: z.string().trim().max(300).optional().default(''),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});
