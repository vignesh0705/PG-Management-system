import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CreditCard,
  Eye,
  Search,
} from 'lucide-react';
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

export const PaymentsPage = () => {
  const now = new Date();
  const [payments, setPayments] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [overduePayments, setOverduePayments] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [monthFilter, setMonthFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [roomFilter, setRoomFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Generate Bills modal
  const [genOpen, setGenOpen] = useState(false);
  const [genMonth, setGenMonth] = useState(now.getMonth() + 1);
  const [genYear, setGenYear] = useState(now.getFullYear());
  const [genDueDay, setGenDueDay] = useState(5);
  const [generating, setGenerating] = useState(false);

  // Record Payment modal
  const [payBill, setPayBill] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('UPI');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [paying, setPaying] = useState(false);

  // Detail modal
  const [detailBill, setDetailBill] = useState(null);

  const loadRooms = useCallback(async () => {
    try {
      const { data } = await api.get('/rooms');
      setRooms(data.data.rooms);
    } catch {
      // ignore
    }
  }, []);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const [mainRes, overdueRes] = await Promise.all([
        api.get('/payments', {
          params: {
            month: monthFilter || undefined,
            year: yearFilter || undefined,
            roomId: roomFilter || undefined,
            status: statusFilter !== 'All' ? statusFilter : undefined,
            search: search || undefined,
            page,
            limit: 12,
          },
        }),
        api.get('/payments', {
          params: { overdue: 'true', limit: 20 },
        }),
      ]);
      setPayments(mainRes.data.data.payments);
      setMeta(mainRes.data.meta);
      setOverduePayments(overdueRes.data.data.payments);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load payments'));
    } finally {
      setLoading(false);
    }
  }, [monthFilter, yearFilter, roomFilter, statusFilter, search, page]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleGenerateBills = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const { data } = await api.post('/payments/generate', {
        billingMonth: Number(genMonth),
        billingYear: Number(genYear),
        dueDay: Number(genDueDay),
      });
      toast.success(data.message);
      setGenOpen(false);
      loadPayments();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to generate monthly bills'));
    } finally {
      setGenerating(false);
    }
  };

  const openPayModal = (bill) => {
    setPayBill(bill);
    setPayAmount(String(bill.pendingAmount));
    setPayMethod('UPI');
    setPayRef('');
    setPayNotes('');
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payBill) return;
    setPaying(true);
    try {
      const { data } = await api.post(`/payments/${payBill._id}/pay`, {
        amount: Number(payAmount),
        paymentMethod: payMethod,
        reference: payRef,
        notes: payNotes,
      });
      toast.success(data.message);
      setPayBill(null);
      loadPayments();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to record payment'));
    } finally {
      setPaying(false);
    }
  };

  const openBillDetail = async (billId) => {
    try {
      const { data } = await api.get(`/payments/${billId}`);
      setDetailBill(data.data.payment);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load payment details'));
    }
  };

  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <AdminLayout title="Monthly Billing & Payments">
      <div className="space-y-6">
        {/* Overdue Payments Separate Section */}
        {overduePayments.length > 0 && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/60 dark:bg-rose-950/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="text-sm font-bold">
                  Overdue Payments ({overduePayments.length})
                </h3>
              </div>
              <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                Total Overdue:{' '}
                {formatCurrency(
                  overduePayments.reduce((s, p) => s + p.pendingAmount, 0)
                )}
              </span>
            </div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {overduePayments.slice(0, 6).map((ov) => (
                <div
                  key={ov._id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-rose-200/80 bg-white px-3.5 py-2.5 text-xs dark:border-rose-900/50 dark:bg-slate-900"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900 dark:text-white">
                      {ov.customerId?.fullName || ov.customerSnapshot?.fullName} (Rm {ov.roomNumber})
                    </p>
                    <p className="text-slate-500">
                      {formatBillingPeriod(ov.billingMonth, ov.billingYear)} • Due {formatDate(ov.dueDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-rose-600">
                      {formatCurrency(ov.pendingAmount)}
                    </p>
                    <button
                      type="button"
                      onClick={() => openPayModal(ov)}
                      className="mt-0.5 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Pay Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filter & Generate Bar */}
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1 max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search customer or room..."
                className="input-field pl-9"
              />
            </div>

            <select
              value={monthFilter}
              onChange={(e) => {
                setMonthFilter(e.target.value);
                setPage(1);
              }}
              className="input-field w-auto"
            >
              <option value="">All Months</option>
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={yearFilter}
              onChange={(e) => {
                setYearFilter(e.target.value);
                setPage(1);
              }}
              className="input-field w-auto"
            >
              <option value="">All Years</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <select
              value={roomFilter}
              onChange={(e) => {
                setRoomFilter(e.target.value);
                setPage(1);
              }}
              className="input-field w-auto"
            >
              <option value="">All Rooms</option>
              {rooms.map((r) => (
                <option key={r._id} value={r._id}>
                  Room {r.roomNumber}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="input-field w-auto"
            >
              <option value="All">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Pending">Pending</option>
              <option value="Unpaid">Unpaid (Pending + Partial)</option>
            </select>
          </div>

          <button type="button" onClick={() => setGenOpen(true)} className="btn-primary">
            <CalendarPlus className="h-4 w-4" />
            Generate Monthly Bills
          </button>
        </div>

        {/* Payments Table */}
        {loading ? (
          <SkeletonTable rows={6} cols={8} />
        ) : payments.length === 0 ? (
          <div className="card p-12 text-center text-sm text-slate-500">
            No payment records match your filters. Click &ldquo;Generate Monthly Bills&rdquo; to create bills for assigned residents.
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Room</th>
                    <th className="px-4 py-3">Period</th>
                    <th className="px-4 py-3">Room Fee</th>
                    <th className="px-4 py-3">Paid</th>
                    <th className="px-4 py-3">Pending</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {payments.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {p.customerId?.fullName || p.customerSnapshot?.fullName}
                          {p.customerId?.isDeleted && (
                            <span className="ml-1.5 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                              Archived
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">
                          {p.customerId?.mobileNumber || p.customerSnapshot?.mobileNumber}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                        {p.roomNumber}
                      </td>
                      <td className="px-4 py-3">
                        {formatBillingPeriod(p.billingMonth, p.billingYear)}
                      </td>
                      <td className="px-4 py-3 font-medium">{formatCurrency(p.roomFee)}</td>
                      <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(p.amountPaid)}
                      </td>
                      <td className="px-4 py-3 font-bold text-rose-600 dark:text-rose-400">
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
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openBillDetail(p._id)}
                            title="View Payment Transactions"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {p.paymentStatus !== 'Paid' && (
                            <button
                              type="button"
                              onClick={() => openPayModal(p)}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              Record Pay
                            </button>
                          )}
                        </div>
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

      {/* Generate Monthly Bills Modal */}
      <Modal
        open={genOpen}
        onClose={() => setGenOpen(false)}
        title="Generate Monthly Rent Bills"
        subtitle="Automatically bills all active assigned residents using each room's current monthly fee"
      >
        <form onSubmit={handleGenerateBills} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Billing Month
              </label>
              <select
                value={genMonth}
                onChange={(e) => setGenMonth(Number(e.target.value))}
                className="input-field"
              >
                {MONTH_NAMES.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Billing Year
              </label>
              <input
                type="number"
                min="2020"
                max="2100"
                value={genYear}
                onChange={(e) => setGenYear(Number(e.target.value))}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Due Day of Month (1–28)
            </label>
            <input
              type="number"
              min="1"
              max="28"
              value={genDueDay}
              onChange={(e) => setGenDueDay(Number(e.target.value))}
              className="input-field"
            />
          </div>

          <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
            Duplicate bills for residents already billed in {MONTH_NAMES[genMonth - 1]} {genYear} are automatically skipped.
          </p>

          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setGenOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={generating} className="btn-primary">
              {generating ? 'Generating...' : 'Generate Bills'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(payBill)}
        onClose={() => setPayBill(null)}
        title="Record Full or Partial Payment"
        subtitle={
          payBill
            ? `${payBill.customerSnapshot?.fullName} • Room ${payBill.roomNumber} (${formatBillingPeriod(
                payBill.billingMonth,
                payBill.billingYear
              )})`
            : ''
        }
      >
        {payBill && (
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 text-center text-xs dark:bg-slate-800/70">
              <div>
                <p className="text-slate-500">Room Fee</p>
                <p className="mt-0.5 font-bold">{formatCurrency(payBill.roomFee)}</p>
              </div>
              <div>
                <p className="text-slate-500">Already Paid</p>
                <p className="mt-0.5 font-bold text-emerald-600">
                  {formatCurrency(payBill.amountPaid)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Pending Balance</p>
                <p className="mt-0.5 font-bold text-rose-600">
                  {formatCurrency(payBill.pendingAmount)}
                </p>
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Payment Amount (₹) *
                </label>
                <button
                  type="button"
                  onClick={() => setPayAmount(String(payBill.pendingAmount))}
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Fill Full Pending ({formatCurrency(payBill.pendingAmount)})
                </button>
              </div>
              <input
                type="number"
                step="0.01"
                min="1"
                max={payBill.pendingAmount}
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="input-field"
              />
              <p className="mt-1 text-xs text-slate-500">
                Remaining pending after payment:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {formatCurrency(Math.max(0, payBill.pendingAmount - Number(payAmount || 0)))}
                </strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Method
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
                  Reference ID
                </label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="UTR / Receipt #"
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Notes
              </label>
              <input
                type="text"
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder="Optional payment note"
                className="input-field"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setPayBill(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={paying} className="btn-primary">
                {paying ? 'Recording...' : 'Record Payment'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Bill Transaction Detail Modal */}
      <Modal
        open={Boolean(detailBill)}
        onClose={() => setDetailBill(null)}
        title="Payment Ledger Details"
        subtitle={
          detailBill
            ? `${detailBill.customerSnapshot?.fullName} • Room ${detailBill.roomNumber} (${formatBillingPeriod(
                detailBill.billingMonth,
                detailBill.billingYear
              )})`
            : ''
        }
        maxWidth="max-w-xl"
      >
        {detailBill && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-4 dark:bg-slate-800/60">
              <div>
                <p className="text-slate-500">Locked Room Fee</p>
                <p className="mt-0.5 font-bold">{formatCurrency(detailBill.roomFee)}</p>
              </div>
              <div>
                <p className="text-slate-500">Total Paid</p>
                <p className="mt-0.5 font-bold text-emerald-600">
                  {formatCurrency(detailBill.amountPaid)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Pending</p>
                <p className="mt-0.5 font-bold text-rose-600">
                  {formatCurrency(detailBill.pendingAmount)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Status</p>
                <div className="mt-0.5">
                  <StatusBadge status={detailBill.paymentStatus} />
                </div>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">
                Partial & Full Payment History ({detailBill.transactions?.length || 0})
              </h4>
              {!detailBill.transactions?.length ? (
                <p className="text-sm text-slate-500">No payments recorded for this bill yet.</p>
              ) : (
                <div className="space-y-2">
                  {detailBill.transactions.map((tx) => (
                    <div
                      key={tx._id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
                    >
                      <div>
                        <p className="font-bold text-emerald-600">
                          {formatCurrency(tx.amount)} via {tx.paymentMethod}
                        </p>
                        <p className="text-slate-500">
                          {formatDate(tx.paidAt)}
                          {tx.reference ? ` • Ref: ${tx.reference}` : ''}
                        </p>
                        {tx.notes && <p className="mt-0.5 text-slate-400">{tx.notes}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
};
