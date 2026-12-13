import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CreditCard, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  MONTH_NAMES,
  formatBillingPeriod,
  formatCurrency,
  formatDate,
} from '../../utils/formatters';

export const PendingPaymentsPage = () => {
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    totalPendingAmount: 0,
    totalExpectedAmount: 0,
    totalPaidSoFar: 0,
    overdueCount: 0,
  });
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('');
  const [status, setStatus] = useState('All');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [payBill, setPayBill] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('UPI');
  const [paying, setPaying] = useState(false);

  const loadPending = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/payments/pending', {
        params: {
          search: search || undefined,
          month: month || undefined,
          status: status !== 'All' ? status : undefined,
          overdueOnly: overdueOnly ? 'true' : undefined,
          page,
          limit: 12,
        },
      });
      setPayments(data.data.payments);
      setSummary(data.data.summary);
      setMeta(data.meta);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load pending payments'));
    } finally {
      setLoading(false);
    }
  }, [search, month, status, overdueOnly, page]);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  const handlePay = async (e) => {
    e.preventDefault();
    if (!payBill) return;
    setPaying(true);
    try {
      await api.post(`/payments/${payBill._id}/pay`, {
        amount: Number(payAmount),
        paymentMethod: payMethod,
      });
      toast.success('Payment recorded');
      setPayBill(null);
      loadPending();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to record payment'));
    } finally {
      setPaying(false);
    }
  };

  return (
    <AdminLayout title="Pending & Overdue Payments">
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Pending Balance
            </p>
            <p className="mt-2 text-2xl font-extrabold text-rose-600">
              {formatCurrency(summary.totalPendingAmount)}
            </p>
          </div>
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Collected on Partial Bills
            </p>
            <p className="mt-2 text-2xl font-extrabold text-emerald-600">
              {formatCurrency(summary.totalPaidSoFar)}
            </p>
          </div>
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Overdue Bills
            </p>
            <p className="mt-2 flex items-center gap-2 text-2xl font-extrabold text-amber-600">
              <AlertCircle className="h-6 w-6" />
              {summary.overdueCount}
            </p>
          </div>
        </div>

        <div className="card flex flex-wrap items-center gap-3 p-4">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search customer, phone, room..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto"
          >
            <option value="">All Months</option>
            {MONTH_NAMES.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto"
          >
            <option value="All">All Unpaid</option>
            <option value="Pending">Pending Only</option>
            <option value="Partially Paid">Partially Paid</option>
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => {
                setOverdueOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded text-rose-600"
            />
            Overdue Only
          </label>
        </div>

        {loading ? (
          <SkeletonTable rows={6} cols={8} />
        ) : payments.length === 0 ? (
          <div className="card p-12 text-center text-sm text-slate-500">
            All filtered bills are settled! No pending payments found.
          </div>
        ) : (
          <div className="card overflow-hidden">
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
                  {payments.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        {p.customerId?.fullName || p.customerSnapshot?.fullName}
                      </td>
                      <td className="px-4 py-3">
                        {p.customerId?.mobileNumber || p.customerSnapshot?.mobileNumber || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                        {p.roomNumber}
                      </td>
                      <td className="px-4 py-3">
                        {formatBillingPeriod(p.billingMonth, p.billingYear)}
                      </td>
                      <td className="px-4 py-3">{formatCurrency(p.roomFee)}</td>
                      <td className="px-4 py-3 text-emerald-600">{formatCurrency(p.amountPaid)}</td>
                      <td className="px-4 py-3 font-bold text-rose-600">
                        {formatCurrency(p.pendingAmount)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {formatDate(p.dueDate)}
                        {p.isOverdue && (
                          <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                            OVERDUE
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.paymentStatus} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setPayBill(p);
                            setPayAmount(String(p.pendingAmount));
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Record Pay
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      <Modal
        open={Boolean(payBill)}
        onClose={() => setPayBill(null)}
        title="Collect Pending Fee"
        subtitle={payBill ? `${payBill.customerSnapshot?.fullName} • Room ${payBill.roomNumber}` : ''}
      >
        {payBill && (
          <form onSubmit={handlePay} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Amount (Max {formatCurrency(payBill.pendingAmount)})
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                max={payBill.pendingAmount}
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="input-field"
              />
            </div>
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
              </select>
            </div>
            <div className="flex justify-end gap-2.5">
              <button type="button" onClick={() => setPayBill(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={paying} className="btn-primary">
                {paying ? 'Saving...' : 'Confirm Payment'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AdminLayout>
  );
};
