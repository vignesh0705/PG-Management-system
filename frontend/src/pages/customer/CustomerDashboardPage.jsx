import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  Box,
  CalendarClock,
  CreditCard,
  IndianRupee,
  Layers,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatBillingPeriod, formatCurrency, formatDate } from '../../utils/formatters';

export const CustomerDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/customers/me/dashboard');
        setData(res.data.data);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load dashboard'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <CustomerLayout title="Resident Dashboard">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </CustomerLayout>
    );
  }

  const { customer, summary, recentPayments } = data || {};

  return (
    <CustomerLayout title="Resident Dashboard">
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-6 text-white shadow-lg shadow-emerald-500/20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
              Welcome Back
            </p>
            <h2 className="mt-1 text-2xl font-extrabold">{customer?.fullName}</h2>
            <p className="mt-1 text-xs text-emerald-100 sm:text-sm">
              {customer?.assignedRoom
                ? `Room ${summary.roomNumber} • Floor ${summary.floorNumber} • ${customer.assignedRoom.roomType}`
                : 'No room assigned yet. Please contact the PG Administrator.'}
            </p>
          </div>
          <Link
            to="/customer/room"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-emerald-700 shadow-sm transition hover:bg-emerald-50 sm:text-sm"
          >
            <Box className="h-4 w-4" />
            Explore My Room in 3D
          </Link>
        </div>

        {/* Requested Dashboard Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-slate-500">Assigned Room</p>
              <BedDouble className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {summary?.roomNumber === 'Unassigned' ? 'Unassigned' : `Room ${summary?.roomNumber}`}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Floor {summary?.floorNumber ?? '—'}
            </p>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-slate-500">Monthly Room Fee</p>
              <IndianRupee className="h-5 w-5 text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {formatCurrency(summary?.monthlyRoomFee)}
            </p>
            <p className="mt-1 text-xs text-slate-500">Current room tariff</p>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-slate-500">This Month Status</p>
              <CreditCard className="h-5 w-5 text-blue-600" />
            </div>
            <div className="mt-2.5">
              <StatusBadge status={summary?.currentMonthStatus} />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Current month pending: {formatCurrency(summary?.currentMonthPending)}
            </p>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Outstanding</p>
              <Wallet className="h-5 w-5 text-rose-600" />
            </div>
            <p
              className={`mt-2 text-2xl font-extrabold ${
                summary?.totalOutstandingBalance > 0 ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {formatCurrency(summary?.totalOutstandingBalance)}
            </p>
            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
              <CalendarClock className="h-3.5 w-3.5" />
              Next due: {formatDate(summary?.nextPaymentDueDate)}
            </p>
          </div>
        </div>

        {/* Summary Stats Row */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-slate-500">Floor Number</p>
              <p className="text-lg font-bold">
                {summary?.floorNumber !== null ? `Floor ${summary?.floorNumber}` : '—'}
              </p>
            </div>
            <Layers className="h-6 w-6 text-slate-400" />
          </div>
          <div className="card flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-slate-500">Paid Months</p>
              <p className="text-lg font-bold text-emerald-600">{summary?.paidMonthsCount || 0}</p>
            </div>
            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              Total Paid: {formatCurrency(summary?.totalPaid)}
            </span>
          </div>
          <div className="card flex items-center justify-between p-4">
            <div>
              <p className="text-xs text-slate-500">Pending / Partial Bills</p>
              <p className="text-lg font-bold text-rose-600">{summary?.pendingMonthsCount || 0}</p>
            </div>
            <Link to="/customer/payments" className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              View Bills →
            </Link>
          </div>
        </div>

        {/* Recent Monthly Bills */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Monthly Fee Statements
            </h3>
            <Link
              to="/customer/history"
              className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Full Payment History →
            </Link>
          </div>

          {!recentPayments?.length ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No monthly bills have been issued yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800">
                  <tr>
                    <th className="px-4 py-3">Billing Month</th>
                    <th className="px-4 py-3">Room</th>
                    <th className="px-4 py-3">Monthly Fee</th>
                    <th className="px-4 py-3">Paid</th>
                    <th className="px-4 py-3">Pending</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentPayments.map((p) => (
                    <tr key={p._id}>
                      <td className="px-4 py-3 font-semibold">
                        {formatBillingPeriod(p.billingMonth, p.billingYear)}
                      </td>
                      <td className="px-4 py-3 font-mono">{p.roomNumber}</td>
                      <td className="px-4 py-3">{formatCurrency(p.roomFee)}</td>
                      <td className="px-4 py-3 text-emerald-600">{formatCurrency(p.amountPaid)}</td>
                      <td className="px-4 py-3 font-bold text-rose-600">
                        {formatCurrency(p.pendingAmount)}
                      </td>
                      <td className="px-4 py-3 text-xs">{formatDate(p.dueDate)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.paymentStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </CustomerLayout>
  );
};
