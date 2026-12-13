import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  MONTH_NAMES,
  exportToCSV,
  exportToPDF,
  formatCurrency,
  formatDate,
} from '../../utils/formatters';

const TABS = [
  { id: 'monthly', label: 'Monthly Revenue & Collection' },
  { id: 'pending', label: 'Pending Payments' },
  { id: 'customers', label: 'Customer Payment Reports' },
  { id: 'occupancy', label: 'Room Occupancy Reports' },
  { id: 'fees', label: 'Fee Change History' },
];

export const ReportsPage = () => {
  const now = new Date();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('monthly');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/reports/overview', {
        params: {
          month: month || undefined,
          year: year || undefined,
        },
      });
      setReport(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load reports'));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const getExportData = () => {
    if (!report) return null;

    if (activeTab === 'monthly') {
      return {
        filename: 'monthly-collection-report',
        title: 'Monthly Revenue & Collection Report',
        headers: ['Period', 'Bills', 'Paid Bills', 'Total Billed (INR)', 'Collected (INR)', 'Pending (INR)'],
        rows: report.monthlyCollectionReport.map((r) => [
          r.period,
          r.billsCount,
          r.paidBills,
          r.totalBilled,
          r.collected,
          r.pending,
        ]),
      };
    }

    if (activeTab === 'pending') {
      return {
        filename: 'pending-payments-report',
        title: 'Pending & Overdue Payments Report',
        headers: ['Customer', 'Mobile', 'Room', 'Period', 'Room Fee', 'Paid', 'Pending', 'Due Date', 'Status'],
        rows: report.pendingPaymentsReport.map((r) => [
          r.customerName,
          r.mobileNumber || '—',
          r.roomNumber,
          r.period,
          r.roomFee,
          r.amountPaid,
          r.pendingAmount,
          formatDate(r.dueDate),
          r.isOverdue ? `${r.paymentStatus} (Overdue)` : r.paymentStatus,
        ]),
      };
    }

    if (activeTab === 'customers') {
      return {
        filename: 'customer-payment-report',
        title: 'Customer Payment Summary Report',
        headers: ['Customer', 'Mobile', 'Room', 'Bills', 'Total Billed', 'Total Paid', 'Total Pending'],
        rows: report.customerPaymentReport.map((r) => [
          r.fullName,
          r.mobileNumber || '—',
          r.roomNumber,
          r.billsCount,
          r.totalBilled,
          r.totalPaid,
          r.totalPending,
        ]),
      };
    }

    if (activeTab === 'occupancy') {
      return {
        filename: 'room-occupancy-report',
        title: 'Room Occupancy & Revenue Potential Report',
        headers: ['Room', 'Floor', 'Type', 'Capacity', 'Occupied', 'Available', 'Occupancy %', 'Monthly Fee', 'Status'],
        rows: report.roomOccupancyReport.map((r) => [
          r.roomNumber,
          r.floorNumber,
          r.roomType,
          r.capacity,
          r.occupiedBeds,
          r.availableBeds,
          `${r.occupancyRate}%`,
          r.monthlyFee,
          r.status,
        ]),
      };
    }

    return {
      filename: 'fee-change-history-report',
      title: 'Room Fee Change Audit History',
      headers: ['Room', 'Old Fee', 'New Fee', 'Updated Date', 'Updated By', 'Reason'],
      rows: report.feeChangeHistory.map((h) => [
        h.roomNumber,
        h.oldFee,
        h.newFee,
        formatDate(h.updatedDate),
        h.updatedByName,
        h.reason || '—',
      ]),
    };
  };

  const handleExportCSV = () => {
    const exp = getExportData();
    if (!exp || exp.rows.length === 0) {
      toast.error('No rows to export');
      return;
    }
    exportToCSV(exp.filename, exp.headers, exp.rows);
    toast.success('CSV report downloaded');
  };

  const handleExportPDF = () => {
    const exp = getExportData();
    if (!exp || exp.rows.length === 0) {
      toast.error('No rows to export');
      return;
    }
    exportToPDF(exp.filename, exp.title, 'Havenly PG Management System', exp.headers, exp.rows);
    toast.success('PDF report downloaded');
  };

  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <AdminLayout title="Reports & Exports">
      <div className="space-y-6">
        {/* Top Totals */}
        {report && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Billed Revenue</p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(report.totals.totalRevenueBilled)}
              </p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Collected</p>
              <p className="mt-1.5 text-2xl font-extrabold text-emerald-600">
                {formatCurrency(report.totals.totalCollected)}
              </p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Pending</p>
              <p className="mt-1.5 text-2xl font-extrabold text-rose-600">
                {formatCurrency(report.totals.totalPending)}
              </p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Bed Occupancy</p>
              <p className="mt-1.5 text-2xl font-extrabold text-indigo-600">
                {report.totals.occupiedBeds} / {report.totals.totalBeds}
              </p>
            </div>
          </div>
        )}

        {/* Filter & Export Controls */}
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="input-field w-auto text-xs"
            >
              <option value="">All Months</option>
              {MONTH_NAMES.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="input-field w-auto text-xs"
            >
              <option value="">All Years</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleExportCSV} className="btn-secondary text-xs">
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              Export CSV
            </button>
            <button type="button" onClick={handleExportPDF} className="btn-primary text-xs">
              <FileText className="h-4 w-4" />
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </button>
          </div>
        </div>

        {/* Report Tabs */}
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === t.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Report Body */}
        {loading ? (
          <SkeletonTable rows={6} cols={6} />
        ) : !report ? null : (
          <div className="space-y-6">
            {activeTab === 'monthly' && (
              <>
                {report.monthlyCollectionReport.length > 0 && (
                  <div className="card p-5">
                    <h3 className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
                      Monthly Collection vs Pending Trend
                    </h3>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[...report.monthlyCollectionReport].reverse()}>
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(v) => formatCurrency(v)} />
                          <Legend />
                          <Bar dataKey="collected" name="Collected" fill="#10b981" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="pending" name="Pending" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                <div className="card overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800">
                      <tr>
                        <th className="px-4 py-3">Period</th>
                        <th className="px-4 py-3">Bills</th>
                        <th className="px-4 py-3">Paid Bills</th>
                        <th className="px-4 py-3">Total Billed</th>
                        <th className="px-4 py-3">Collected</th>
                        <th className="px-4 py-3">Pending</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {report.monthlyCollectionReport.map((row) => (
                        <tr key={row.key}>
                          <td className="px-4 py-3 font-semibold">{row.period}</td>
                          <td className="px-4 py-3">{row.billsCount}</td>
                          <td className="px-4 py-3">{row.paidBills}</td>
                          <td className="px-4 py-3">{formatCurrency(row.totalBilled)}</td>
                          <td className="px-4 py-3 font-semibold text-emerald-600">
                            {formatCurrency(row.collected)}
                          </td>
                          <td className="px-4 py-3 font-semibold text-rose-600">
                            {formatCurrency(row.pending)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {activeTab === 'pending' && (
              <div className="card overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800">
                    <tr>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Mobile</th>
                      <th className="px-4 py-3">Room</th>
                      <th className="px-4 py-3">Period</th>
                      <th className="px-4 py-3">Fee</th>
                      <th className="px-4 py-3">Paid</th>
                      <th className="px-4 py-3">Pending</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {report.pendingPaymentsReport.map((row) => (
                      <tr key={row._id}>
                        <td className="px-4 py-3 font-semibold">{row.customerName}</td>
                        <td className="px-4 py-3">{row.mobileNumber || '—'}</td>
                        <td className="px-4 py-3 font-mono">{row.roomNumber}</td>
                        <td className="px-4 py-3">{row.period}</td>
                        <td className="px-4 py-3">{formatCurrency(row.roomFee)}</td>
                        <td className="px-4 py-3 text-emerald-600">{formatCurrency(row.amountPaid)}</td>
                        <td className="px-4 py-3 font-bold text-rose-600">{formatCurrency(row.pendingAmount)}</td>
                        <td className="px-4 py-3 text-xs">{formatDate(row.dueDate)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={row.isOverdue ? 'Overdue' : row.paymentStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'customers' && (
              <div className="card overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800">
                    <tr>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Mobile</th>
                      <th className="px-4 py-3">Room</th>
                      <th className="px-4 py-3">Bills</th>
                      <th className="px-4 py-3">Total Billed</th>
                      <th className="px-4 py-3">Total Paid</th>
                      <th className="px-4 py-3">Total Pending</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {report.customerPaymentReport.map((row) => (
                      <tr key={row.customerId}>
                        <td className="px-4 py-3 font-semibold">{row.fullName}</td>
                        <td className="px-4 py-3">{row.mobileNumber || '—'}</td>
                        <td className="px-4 py-3 font-mono">{row.roomNumber}</td>
                        <td className="px-4 py-3">{row.billsCount}</td>
                        <td className="px-4 py-3">{formatCurrency(row.totalBilled)}</td>
                        <td className="px-4 py-3 text-emerald-600">{formatCurrency(row.totalPaid)}</td>
                        <td className="px-4 py-3 font-bold text-rose-600">{formatCurrency(row.totalPending)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'occupancy' && (
              <div className="card overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800">
                    <tr>
                      <th className="px-4 py-3">Room</th>
                      <th className="px-4 py-3">Floor</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Beds (Occ/Cap)</th>
                      <th className="px-4 py-3">Occupancy</th>
                      <th className="px-4 py-3">Monthly Fee</th>
                      <th className="px-4 py-3">Active Revenue</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {report.roomOccupancyReport.map((row) => (
                      <tr key={row._id}>
                        <td className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          Room {row.roomNumber}
                        </td>
                        <td className="px-4 py-3">Floor {row.floorNumber}</td>
                        <td className="px-4 py-3">{row.roomType}</td>
                        <td className="px-4 py-3">
                          {row.occupiedBeds} / {row.capacity}
                        </td>
                        <td className="px-4 py-3 font-semibold">{row.occupancyRate}%</td>
                        <td className="px-4 py-3">{formatCurrency(row.monthlyFee)}</td>
                        <td className="px-4 py-3 font-semibold text-emerald-600">
                          {formatCurrency(row.potentialMonthlyRevenue)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={row.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'fees' && (
              <div className="card overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800">
                    <tr>
                      <th className="px-4 py-3">Room</th>
                      <th className="px-4 py-3">Old Fee</th>
                      <th className="px-4 py-3">New Fee</th>
                      <th className="px-4 py-3">Updated Date</th>
                      <th className="px-4 py-3">Updated By</th>
                      <th className="px-4 py-3">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {report.feeChangeHistory.map((h) => (
                      <tr key={h._id}>
                        <td className="px-4 py-3 font-mono font-bold">Room {h.roomNumber}</td>
                        <td className="px-4 py-3">{formatCurrency(h.oldFee)}</td>
                        <td className="px-4 py-3 font-bold text-indigo-600">{formatCurrency(h.newFee)}</td>
                        <td className="px-4 py-3 text-xs">{formatDate(h.updatedDate)}</td>
                        <td className="px-4 py-3 text-xs">{h.updatedByName}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{h.reason || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
