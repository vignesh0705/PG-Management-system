import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  exportToPDF,
  formatBillingPeriod,
  formatCurrency,
  formatDate,
} from '../../utils/formatters';

export const CustomerPaymentHistoryPage = () => {
  const [payments, setPayments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/customers/me/payments', {
        params: statusFilter !== 'All' ? { status: statusFilter } : undefined,
      });
      setPayments(data.data.payments);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load payment history'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleDownloadStatement = () => {
    if (payments.length === 0) {
      toast.error('No bills to export');
      return;
    }
    exportToPDF(
      'my-pg-payment-statement',
      'Resident Monthly Payment Statement',
      'Havenly PG Resident Portal',
      ['Period', 'Room', 'Monthly Fee', 'Paid', 'Pending', 'Due Date', 'Status'],
      payments.map((p) => [
        formatBillingPeriod(p.billingMonth, p.billingYear),
        p.roomNumber,
        p.roomFee,
        p.amountPaid,
        p.pendingAmount,
        formatDate(p.dueDate),
        p.paymentStatus,
      ])
    );
    toast.success('Statement PDF downloaded');
  };

  return (
    <CustomerLayout title="Payment History">
      <div className="space-y-6">
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2">
            {['All', 'Paid', 'Partially Paid', 'Pending'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  statusFilter === st
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button type="button" onClick={handleDownloadStatement} className="btn-secondary text-xs">
            <Download className="h-4 w-4" />
            Download PDF Statement
          </button>
        </div>

        {loading ? (
          <SkeletonTable rows={5} cols={6} />
        ) : payments.length === 0 ? (
          <div className="card p-10 text-center text-sm text-slate-500">
            No bills match this filter.
          </div>
        ) : (
          <div className="space-y-3">
            {payments.map((p) => {
              const expanded = expandedId === p._id;
              return (
                <div key={p._id} className="card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : p._id)}
                    className="flex w-full flex-wrap items-center justify-between gap-4 p-4 text-left transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {formatBillingPeriod(p.billingMonth, p.billingYear)} • Room {p.roomNumber}
                      </p>
                      <p className="text-xs text-slate-500">Due Date: {formatDate(p.dueDate)}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm">
                      <div>
                        <span className="text-slate-400">Fee: </span>
                        <strong>{formatCurrency(p.roomFee)}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Paid: </span>
                        <strong className="text-emerald-600">{formatCurrency(p.amountPaid)}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Pending: </span>
                        <strong className="text-rose-600">{formatCurrency(p.pendingAmount)}</strong>
                      </div>
                      <StatusBadge status={p.paymentStatus} />
                      {expanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {expanded && (
                    <div className="border-t border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Partial & Full Payment Transactions ({p.transactions?.length || 0})
                      </p>
                      {!p.transactions?.length ? (
                        <p className="text-xs text-slate-500">No payments recorded for this bill yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {p.transactions.map((tx) => (
                            <div
                              key={tx._id}
                              className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 text-xs shadow-sm dark:bg-slate-900"
                            >
                              <div>
                                <p className="font-bold text-emerald-600">
                                  {formatCurrency(tx.amount)} via {tx.paymentMethod}
                                </p>
                                <p className="text-slate-500">
                                  {formatDate(tx.paidAt)}
                                  {tx.reference ? ` • Ref: ${tx.reference}` : ''}
                                </p>
                              </div>
                              {tx.notes && <span className="text-slate-400">{tx.notes}</span>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </CustomerLayout>
  );
};
