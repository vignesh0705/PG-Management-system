import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  BedDouble,
  Box,
  CheckCircle2,
  DoorOpen,
  IndianRupee,
  Search,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { SkeletonCard, SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Pagination } from '../../components/ui/Pagination';
import { Modal } from '../../components/ui/Modal';
import { formatBillingPeriod, formatCurrency, formatDate } from '../../utils/formatters';

const PIE_COLORS = ['#10b981', '#f43f5e'];

export const AdminDashboardPage = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loadingDash, setLoadingDash] = useState(true);

  const [pendingList, setPendingList] = useState([]);
  const [pendingMeta, setPendingMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loadingPending, setLoadingPending] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [payModalBill, setPayModalBill] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('UPI');
  const [payRef, setPayRef] = useState('');
  const [paying, setPaying] = useState(false);

  const fetchDashboard = useCallback(async () => {
    setLoadingDash(true);
    try {
      const { data } = await api.get('/admin/dashboard');
      setDashboard(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load dashboard'));
    } finally {
      setLoadingDash(false);
    }
  }, []);

  const fetchPending = useCallback(async () => {
    setLoadingPending(true);
    try {
      const params = {
        page,
        limit: 6,
        search,
        overdueOnly: overdueOnly ? 'true' : undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
      };
      const { data } = await api.get('/payments/pending', { params });
      setPendingList(data.data.payments);
      setPendingMeta(data.meta);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load pending payments'));
    } finally {
      setLoadingPending(false);
    }
  }, [page, search, statusFilter, overdueOnly]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const openPayModal = (bill) => {
    setPayModalBill(bill);
    setPayAmount(String(bill.pendingAmount));
    setPayMethod('UPI');
    setPayRef('');
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payModalBill) return;
    setPaying(true);
    try {
      await api.post(`/payments/${payModalBill._id}/pay`, {
        amount: Number(payAmount),
        paymentMethod: payMethod,
        reference: payRef,
      });
      toast.success('Payment recorded successfully');
      setPayModalBill(null);
      fetchDashboard();
      fetchPending();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to record payment'));
    } finally {
      setPaying(false);
    }
  };

  const cards = dashboard?.cards;

  const summaryCards = cards
    ? [
        {
          label: 'Total Customers',
          value: cards.totalCustomers,
          sub: `${cards.occupiedBeds} active bed(s) occupied`,
          icon: Users,
          color: 'from-indigo-500 to-indigo-600',
        },
        {
          label: 'Total Rooms',
          value: cards.totalRooms,
          sub: `${cards.totalBeds} total bed capacity`,
          icon: BedDouble,
          color: 'from-violet-500 to-purple-600',
        },
        {
          label: 'Occupied Rooms',
          value: cards.occupiedRooms,
          sub: `${cards.occupiedBeds} resident(s) residing`,
          icon: UserCheck,
          color: 'from-blue-500 to-cyan-600',
        },
        {
          label: 'Available Rooms',
          value: cards.availableRooms,
          sub: `${cards.availableBeds} vacant bed(s) open`,
          icon: DoorOpen,
          color: 'from-emerald-500 to-teal-600',
        },
        {
          label: 'Monthly Expected Revenue',
          value: formatCurrency(cards.totalMonthlyExpectedRevenue),
          sub: 'Current billing cycle target',
          icon: TrendingUp,
          color: 'from-sky-500 to-indigo-600',
        },
        {
          label: 'Total Fees Collected',
          value: formatCurrency(cards.totalFeesCollected),
          sub: `${formatCurrency(cards.currentMonthCollected)} this month`,
          icon: Wallet,
          color: 'from-emerald-600 to-green-600',
        },
        {
          label: 'Total Pending Fees',
          value: formatCurrency(cards.totalPendingFees),
          sub: 'Outstanding across all bills',
          icon: IndianRupee,
          color: 'from-rose-500 to-red-600',
        },
        {
          label: 'Customers w/ Pending Fees',
          value: cards.customersWithPendingFees,
          sub: 'Require payment follow-up',
          icon: AlertCircle,
          color: 'from-amber-500 to-orange-600',
        },
      ]
    : [];

  return (
    <AdminLayout title="Admin Dashboard">
      <div className="space-y-6">
        {/* Top Action Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 p-5 text-white shadow-lg shadow-indigo-500/20">
          <div>
            <h2 className="text-lg font-bold">Property & Billing Overview</h2>
            <p className="text-xs text-indigo-100 sm:text-sm">
              Real-time occupancy, monthly rent collection, and interactive 3D building state.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/admin/building-3d"
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/25 sm:text-sm"
            >
              <Box className="h-4 w-4" />
              Launch 3D Building
            </Link>
            <Link
              to="/admin/payments"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 sm:text-sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              Generate Monthly Bills
            </Link>
          </div>
        </div>

        {/* 8 Summary Cards */}
        {loadingDash ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {summaryCards.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="card p-5 transition hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {item.label}
                      </p>
                      <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                        {item.value}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.sub}</p>
                    </div>
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${item.color} text-white shadow-sm`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Charts Row */}
        {!loadingDash && dashboard && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Monthly Fee Collection */}
            <div className="card p-5 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Monthly Fee Collection
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Collected vs pending fees (last 6 months)
                  </p>
                </div>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboard.charts.monthlyCollection}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatCurrency(val)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="collected" name="Collected" fill="#10b981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="pending" name="Pending" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Paid vs Pending Fees */}
            <div className="card p-5 lg:col-span-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Paid vs Pending Fees
              </h3>
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                Overall collection split
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dashboard.charts.paidVsPending}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={4}
                    >
                      {dashboard.charts.paidVsPending.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatCurrency(val)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center text-xs dark:border-slate-800">
                <div>
                  <p className="font-bold text-emerald-600">{dashboard.charts.billCounts.paid}</p>
                  <p className="text-slate-500">Paid</p>
                </div>
                <div>
                  <p className="font-bold text-amber-600">{dashboard.charts.billCounts.partiallyPaid}</p>
                  <p className="text-slate-500">Partial</p>
                </div>
                <div>
                  <p className="font-bold text-rose-600">{dashboard.charts.billCounts.pending}</p>
                  <p className="text-slate-500">Pending</p>
                </div>
              </div>
            </div>

            {/* Room Occupancy Statistics */}
            <div className="card p-5 lg:col-span-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Room Occupancy Statistics
              </h3>
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                Occupied vs available beds per floor
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboard.charts.floorOccupancyStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                    <XAxis dataKey="floor" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="occupiedBeds" name="Occupied Beds" stackId="beds" fill="#6366f1" />
                    <Bar dataKey="availableBeds" name="Available Beds" stackId="beds" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                {dashboard.charts.roomStatusStats.map((s) => (
                  <span
                    key={s.status}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {s.status}: {s.count}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Pending Payments Section */}
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Pending Payments
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track unpaid & partially paid monthly rent balances
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name, phone, room..."
                  className="input-field py-2 pl-9 text-xs sm:w-56"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="input-field w-auto py-2 text-xs"
              >
                <option value="All">All Unpaid</option>
                <option value="Pending">Pending Only</option>
                <option value="Partially Paid">Partially Paid</option>
              </select>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={overdueOnly}
                  onChange={(e) => {
                    setOverdueOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="rounded text-indigo-600"
                />
                Overdue Only
              </label>
            </div>
          </div>

          {loadingPending ? (
            <SkeletonTable rows={4} cols={7} />
          ) : pendingList.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No pending payments match the current filters.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Mobile</th>
                      <th className="px-4 py-3">Room</th>
                      <th className="px-4 py-3">Period</th>
                      <th className="px-4 py-3">Room Fee</th>
                      <th className="px-4 py-3">Paid</th>
                      <th className="px-4 py-3">Pending</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {pendingList.map((bill) => (
                      <tr key={bill._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                          {bill.customerId?.fullName || bill.customerSnapshot?.fullName}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {bill.customerId?.mobileNumber || bill.customerSnapshot?.mobileNumber || '—'}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                          {bill.roomNumber}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {formatBillingPeriod(bill.billingMonth, bill.billingYear)}
                        </td>
                        <td className="px-4 py-3 font-medium">{formatCurrency(bill.roomFee)}</td>
                        <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(bill.amountPaid)}
                        </td>
                        <td className="px-4 py-3 font-bold text-rose-600 dark:text-rose-400">
                          {formatCurrency(bill.pendingAmount)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {formatDate(bill.dueDate)}
                          {bill.isOverdue && (
                            <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                              OVERDUE
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={bill.paymentStatus} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openPayModal(bill)}
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                          >
                            Record Pay
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={pendingMeta.page}
                totalPages={pendingMeta.totalPages}
                total={pendingMeta.total}
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      </div>

      {/* Quick Record Payment Modal */}
      <Modal
        open={Boolean(payModalBill)}
        onClose={() => setPayModalBill(null)}
        title="Record Payment"
        subtitle={
          payModalBill
            ? `${payModalBill.customerSnapshot?.fullName} • Room ${payModalBill.roomNumber} (${formatBillingPeriod(
                payModalBill.billingMonth,
                payModalBill.billingYear
              )})`
            : ''
        }
      >
        {payModalBill && (
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 text-center text-xs dark:bg-slate-800/70">
              <div>
                <p className="text-slate-500">Room Fee</p>
                <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                  {formatCurrency(payModalBill.roomFee)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Paid</p>
                <p className="mt-0.5 font-bold text-emerald-600">
                  {formatCurrency(payModalBill.amountPaid)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Pending</p>
                <p className="mt-0.5 font-bold text-rose-600">
                  {formatCurrency(payModalBill.pendingAmount)}
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Amount to Record (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                max={payModalBill.pendingAmount}
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Payment Method
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="input-field"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Reference / Txn ID
                </label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="Optional ref"
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setPayModalBill(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={paying} className="btn-primary">
                {paying ? 'Recording...' : 'Confirm Payment'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AdminLayout>
  );
};
