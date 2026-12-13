import mongoose from 'mongoose';
import { env } from './env.js';

let transactionSupported = false;

export const connectDB = async (uri = env.MONGO_URI) => {
  const conn = await mongoose.connect(uri);

  try {
    const adminDb = conn.connection.db.admin();
    const hello = await adminDb.command({ hello: 1 });
    transactionSupported = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    transactionSupported = false;
  }

  return conn;
};

export const isTransactionSupported = () => transactionSupported;

/**
 * Executes work inside a MongoDB multi-document transaction when supported
 * (replica set or mongos), and falls back cleanly on standalone instances.
 */
export const runWithTransaction = async (work) => {
  if (!transactionSupported) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};
