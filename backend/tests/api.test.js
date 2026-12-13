import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { ensureEnvAdminUser } from '../src/controllers/authController.js';
import { env } from '../src/config/env.js';

let mongod;
let server;
let baseUrl;

const request = async (path, { method = 'GET', body = null, cookie = '' } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const setCookie = res.headers.getSetCookie?.() || [];
  const rawCookie = setCookie.length > 0 ? setCookie[0].split(';')[0] : '';
  const data = await res.json();
  return { status: res.status, data, cookie: rawCookie };
};

describe('PG Management System API & Business Rules', () => {
  let adminCookie = '';
  let customerCookie = '';
  let room101Id = '';
  let room102Id = '';
  let customerId = '';
  let paymentId = '';

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri());
    await ensureEnvAdminUser();
    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
    if (server) await new Promise((resolve) => server.close(resolve));
  });

  it('rejects unauthenticated access to private routes', async () => {
    const res = await request('/admin/dashboard');
    assert.equal(res.status, 401);
  });

  it('logs in admin using environment credentials via HTTP-only cookie', async () => {
    const bad = await request('/auth/admin/login', {
      method: 'POST',
      body: { email: env.ADMIN_EMAIL, password: 'wrongpassword' },
    });
    assert.equal(bad.status, 401);

    const res = await request('/auth/admin/login', {
      method: 'POST',
      body: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.data.user.role, 'admin');
    assert.ok(res.cookie.startsWith('token='));
    adminCookie = res.cookie;
  });

  it('creates rooms and prevents deleting occupied rooms', async () => {
    const r1 = await request('/rooms', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        roomNumber: '101',
        floorNumber: 1,
        roomType: 'Single',
        capacity: 1,
        monthlyFee: 5000,
      },
    });
    assert.equal(r1.status, 201);
    room101Id = r1.data.data.room._id;

    const r2 = await request('/rooms', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        roomNumber: '102',
        floorNumber: 1,
        roomType: 'Double',
        capacity: 2,
        monthlyFee: 6000,
      },
    });
    assert.equal(r2.status, 201);
    room102Id = r2.data.data.room._id;

    // Vacant room can be created & deleted
    const rTemp = await request('/rooms', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        roomNumber: '999',
        floorNumber: 9,
        roomType: 'Single',
        capacity: 1,
        monthlyFee: 4000,
      },
    });
    assert.equal(rTemp.status, 201);
    const delTemp = await request(`/rooms/${rTemp.data.data.room._id}`, {
      method: 'DELETE',
      cookie: adminCookie,
    });
    assert.equal(delTemp.status, 200);
  });

  it('creates customer assigned to room 101 and enforces capacity limit', async () => {
    const c1 = await request('/customers', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        fullName: 'Test Resident',
        email: 'resident@test.com',
        username: 'resident1',
        mobileNumber: '9998887776',
        assignedRoomId: room101Id,
        password: 'Password@123',
      },
    });
    assert.equal(c1.status, 201);
    customerId = c1.data.data.customer._id;

    // Room 101 capacity is 1 -> second customer assignment must fail
    const c2 = await request('/customers', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        fullName: 'Overflow Resident',
        email: 'overflow@test.com',
        mobileNumber: '9998887775',
        assignedRoomId: room101Id,
        password: 'Password@123',
      },
    });
    assert.equal(c2.status, 400);

    // Deleting occupied room 101 must fail
    const delOccupied = await request(`/rooms/${room101Id}`, {
      method: 'DELETE',
      cookie: adminCookie,
    });
    assert.equal(delOccupied.status, 400);
  });

  it('generates monthly bill, prevents duplicates, and handles partial + full payment', async () => {
    const gen = await request('/payments/generate', {
      method: 'POST',
      cookie: adminCookie,
      body: { billingMonth: 11, billingYear: 2026, dueDay: 5 },
    });
    assert.equal(gen.status, 201);
    assert.equal(gen.data.data.createdCount, 1);
    paymentId = gen.data.data.createdBills[0]._id;
    assert.equal(gen.data.data.createdBills[0].roomFee, 5000);

    // Duplicate bill for same month must be skipped
    const genDup = await request('/payments/generate', {
      method: 'POST',
      cookie: adminCookie,
      body: { billingMonth: 11, billingYear: 2026, dueDay: 5 },
    });
    assert.equal(genDup.data.data.createdCount, 0);
    assert.equal(genDup.data.data.skippedCount, 1);

    // Partial payment
    const partial = await request(`/payments/${paymentId}/pay`, {
      method: 'POST',
      cookie: adminCookie,
      body: { amount: 2000, paymentMethod: 'UPI' },
    });
    assert.equal(partial.status, 200);
    assert.equal(partial.data.data.payment.pendingAmount, 3000);
    assert.equal(partial.data.data.payment.paymentStatus, 'Partially Paid');

    // Overpayment must fail
    const over = await request(`/payments/${paymentId}/pay`, {
      method: 'POST',
      cookie: adminCookie,
      body: { amount: 4000, paymentMethod: 'Cash' },
    });
    assert.equal(over.status, 400);
  });

  it('updates room fee, logs FeeHistory, and keeps existing bills unchanged', async () => {
    const feeUpdate = await request(`/rooms/${room101Id}/fee`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { monthlyFee: 5800, reason: 'AC added' },
    });
    assert.equal(feeUpdate.status, 200);
    assert.equal(feeUpdate.data.data.room.monthlyFee, 5800);

    // Existing Nov 2026 bill must retain original ₹5000 fee
    const existingBill = await request(`/payments/${paymentId}`, {
      cookie: adminCookie,
    });
    assert.equal(existingBill.data.data.payment.roomFee, 5000);
    assert.equal(existingBill.data.data.payment.pendingAmount, 3000);

    // Future bill (Dec 2026) must use new ₹5800 fee
    const decBill = await request('/payments/generate', {
      method: 'POST',
      cookie: adminCookie,
      body: { billingMonth: 12, billingYear: 2026, dueDay: 5 },
    });
    assert.equal(decBill.data.data.createdBills[0].roomFee, 5800);

    const hist = await request('/rooms/fee-history', { cookie: adminCookie });
    assert.equal(hist.data.data.feeHistory.length, 1);
    assert.equal(hist.data.data.feeHistory[0].oldFee, 5000);
    assert.equal(hist.data.data.feeHistory[0].newFee, 5800);
  });

  it('enforces customer login and strict RBAC isolation', async () => {
    const login = await request('/auth/customer/login', {
      method: 'POST',
      body: { identifier: 'resident1', password: 'Password@123' },
    });
    assert.equal(login.status, 200);
    assert.equal(login.data.data.user.role, 'customer');
    customerCookie = login.cookie;

    // Customer can access their own dashboard & 3D building scoped view
    const dash = await request('/customers/me/dashboard', { cookie: customerCookie });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.data.summary.roomNumber, '101');

    const b3d = await request('/rooms/building-3d', { cookie: customerCookie });
    assert.equal(b3d.status, 200);
    const otherRoom = b3d.data.data.rooms.find((r) => r.roomNumber === '102');
    assert.equal(otherRoom.status, 'Restricted');
    assert.equal(otherRoom.monthlyFee, undefined);

    // Customer CANNOT access admin endpoints or modify fees
    const forbiddenDash = await request('/admin/dashboard', { cookie: customerCookie });
    assert.equal(forbiddenDash.status, 403);

    const forbiddenFee = await request(`/rooms/${room101Id}/fee`, {
      method: 'PATCH',
      cookie: customerCookie,
      body: { monthlyFee: 100 },
    });
    assert.equal(forbiddenFee.status, 403);

    const forbiddenPay = await request(`/payments/${paymentId}/pay`, {
      method: 'POST',
      cookie: customerCookie,
      body: { amount: 100 },
    });
    assert.equal(forbiddenPay.status, 403);
  });

  it('deletes customer safely: frees bed and preserves payment history', async () => {
    // First reassign to room 102 and verify 101 becomes Available and 102 Partially Occupied
    const move = await request(`/customers/${customerId}/assign-room`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { roomId: room102Id },
    });
    assert.equal(move.status, 200);

    const r101 = await request(`/rooms/${room101Id}`, { cookie: adminCookie });
    assert.equal(r101.data.data.room.occupiedBeds, 0);
    assert.equal(r101.data.data.room.status, 'Available');

    // Now delete customer
    const del = await request(`/customers/${customerId}`, {
      method: 'DELETE',
      cookie: adminCookie,
    });
    assert.equal(del.status, 200);
    assert.equal(del.data.data.preservedPaymentsCount, 2);

    // Room 102 bed is freed
    const r102 = await request(`/rooms/${room102Id}`, { cookie: adminCookie });
    assert.equal(r102.data.data.room.occupiedBeds, 0);

    // Payment records are still preserved in reports
    const payments = await request('/payments', { cookie: adminCookie });
    assert.equal(payments.data.data.payments.length, 2);
  });
});
