import { useEffect, useState } from 'react';
import { CalendarClock, CreditCard, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatBillingPeriod, formatCurrency, formatDate } from '../../utils/formatters';

export const MyPaymentsPage = () => {
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({ totalOutstanding: 0, totalPaid: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/customers/me/payments');
        setPayments(data.data.payments);
        setSummary(data.data.summary);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load payments'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const unpaidBills = payments.filter((p) => p.paymentStatus !== 'Paid');
  const paidBills = payments.filter((p) => p.paymentStatus === 'Paid');

  return (
    <CustomerLayout title="My Monthly Payments">
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-slate-500">Outstanding Balance</p>
              <Wallet className="h-5 w-5 text-rose-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-rose-600">
              {formatCurrency(summary.totalOutstanding)}
            </p>
          </div>
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Paid to Date</p>
              <CreditCard className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-600">
              {formatCurrency(summary.totalPaid)}
            </p>
          </div>
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase text-slate-500">Pending / Partial Bills</p>
              <CalendarClock className="h-5 w-5 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {unpaidBills.length}
            </p>
          </div>
        </div>

        {/* Pending & Partial Bills */}
        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 p-5 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Pending & Partial Fee Bills
            </h2>
            <p className="text-xs text-slate-500">
              Bills with remaining balance due (contact PG Administrator to settle payments)
            </p>
          </div>

          {loading ? (
            <SkeletonTable rows={3} cols={6} />
          ) : unpaidBills.length === 0 ? (
            <div className="p-8 text-center text-sm font-medium text-emerald-600">
              All your monthly rent bills are paid up to date!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800">
                  <tr>
                    <th className="px-4 py-3">Billing Period</th>
                    <th className="px-4 py-3">Room</th>
                    <th className="px-4 py-3">Monthly Fee</th>
                    <th className="px-4 py-3">Paid So Far</th>
                    <th className="px-4 py-3">Pending Amount</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {unpaidBills.map((b) => (
                    <tr key={b._id}>
                      <td className="px-4 py-3 font-semibold">
                        {formatBillingPeriod(b.billingMonth, b.billingYear)}
                      </td>
                      <td className="px-4 py-3 font-mono">{b.roomNumber}</td>
                      <td className="px-4 py-3">{formatCurrency(b.roomFee)}</td>
                      <td className="px-4 py-3 text-emerald-600">{formatCurrency(b.amountPaid)}</td>
                      <td className="px-4 py-3 font-bold text-rose-600">
                        {formatCurrency(b.pendingAmount)}
                      </td>
                      <td className="px-4 py-3 text-xs">{formatDate(b.dueDate)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={b.paymentStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Settled Months Preview */}
        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 p-5 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Settled Monthly Bills ({paidBills.length})
            </h2>
          </div>
          {!loading && paidBills.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No settled bills yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800">
                  <tr>
                    <th className="px-4 py-3">Period</th>
                    <th className="px-4 py-3">Room</th>
                    <th className="px-4 py-3">Fee</th>
                    <th className="px-4 py-3">Paid</th>
                    <th className="px-4 py-3">Last Payment Date</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paidBills.map((b) => (
                    <tr key={b._id}>
                      <td className="px-4 py-3 font-semibold">
                        {formatBillingPeriod(b.billingMonth, b.billingYear)}
                      </td>
                      <td className="px-4 py-3 font-mono">{b.roomNumber}</td>
                      <td className="px-4 py-3">{formatCurrency(b.roomFee)}</td>
                      <td className="px-4 py-3 text-emerald-600">{formatCurrency(b.amountPaid)}</td>
                      <td className="px-4 py-3 text-xs">{formatDate(b.paymentDate)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={b.paymentStatus} />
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
