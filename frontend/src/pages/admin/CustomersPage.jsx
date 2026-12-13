import { useCallback, useEffect, useState } from 'react';
import {
  BedDouble,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Modal } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { Pagination } from '../../components/ui/Pagination';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatBillingPeriod, formatCurrency, formatDate } from '../../utils/formatters';

const EMPTY_FORM = {
  fullName: '',
  email: '',
  username: '',
  mobileNumber: '',
  address: '',
  emergencyContact: '',
  joinDate: new Date().toISOString().slice(0, 10),
  assignedRoomId: '',
  password: '',
};

export const CustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [assignModalCust, setAssignModalCust] = useState(null);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadRooms = useCallback(async () => {
    try {
      const { data } = await api.get('/rooms');
      setRooms(data.data.rooms);
    } catch {
      // handled silently
    }
  }, []);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/customers', {
        params: {
          search,
          paymentStatus: statusFilter,
          page,
          limit: 10,
        },
      });
      setCustomers(data.data.customers);
      setMeta(data.meta);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to fetch customers'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openCreateModal = () => {
    setEditingCustomer(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEditModal = (cust) => {
    setEditingCustomer(cust);
    setForm({
      fullName: cust.fullName || '',
      email: cust.email || '',
      username: cust.username || '',
      mobileNumber: cust.mobileNumber || '',
      address: cust.address || '',
      emergencyContact: cust.emergencyContact || '',
      joinDate: cust.joinDate ? new Date(cust.joinDate).toISOString().slice(0, 10) : '',
      assignedRoomId: cust.assignedRoom?._id || '',
      password: '',
    });
    setFormOpen(true);
  };

  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        assignedRoomId: form.assignedRoomId || null,
      };
      if (editingCustomer) {
        if (!payload.password) delete payload.password;
        await api.put(`/customers/${editingCustomer._id}`, payload);
        toast.success('Customer updated successfully');
      } else {
        await api.post('/customers', payload);
        toast.success('Customer created successfully');
      }
      setFormOpen(false);
      loadCustomers();
      loadRooms();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save customer'));
    } finally {
      setSaving(false);
    }
  };

  const openDetailModal = async (custId) => {
    setDetailLoading(true);
    setDetailData({ customer: null, payments: [], summary: null });
    try {
      const { data } = await api.get(`/customers/${custId}`);
      setDetailData(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load customer details'));
      setDetailData(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAssignRoom = async (e) => {
    e.preventDefault();
    if (!assignModalCust) return;
    setAssigning(true);
    try {
      const { data } = await api.patch(`/customers/${assignModalCust._id}/assign-room`, {
        roomId: selectedRoomId || null,
      });
      toast.success(data.message);
      setAssignModalCust(null);
      loadCustomers();
      loadRooms();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update room assignment'));
    } finally {
      setAssigning(false);
    }
  };

  const handleDeleteCustomer = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/customers/${deleteTarget._id}`);
      toast.success(data.message);
      setDeleteTarget(null);
      loadCustomers();
      loadRooms();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete customer'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout title="Customer Management">
      <div className="space-y-6">
        {/* Header Controls */}
        <div className="card flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative min-w-[240px] flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, mobile, email, or room..."
                className="input-field pl-10"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="input-field w-auto"
            >
              <option value="All">All Payment States</option>
              <option value="HasPending">Has Pending Fees</option>
              <option value="Paid">Latest Bill Paid</option>
              <option value="Partially Paid">Latest Bill Partial</option>
              <option value="Pending">Latest Bill Pending</option>
            </select>
          </div>

          <button type="button" onClick={openCreateModal} className="btn-primary">
            <UserPlus className="h-4 w-4" />
            Add New Customer
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <SkeletonTable rows={6} cols={7} />
        ) : customers.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
              No customers found
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Add a resident or adjust your search query.
            </p>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3.5">Resident</th>
                    <th className="px-4 py-3.5">Contact</th>
                    <th className="px-4 py-3.5">Assigned Room</th>
                    <th className="px-4 py-3.5">Monthly Fee</th>
                    <th className="px-4 py-3.5">Pending Fees</th>
                    <th className="px-4 py-3.5">Join Date</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {customers.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900 dark:text-white">{c.fullName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {c.username ? `@${c.username} • ` : ''}
                          {c.email}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                        <p>{c.mobileNumber}</p>
                        {c.emergencyContact && (
                          <p className="text-xs text-slate-400">ICE: {c.emergencyContact}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {c.assignedRoom ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 font-mono text-xs font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                            <BedDouble className="h-3.5 w-3.5" />
                            Room {c.assignedRoom.roomNumber} (F{c.assignedRoom.floorNumber})
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-800 dark:text-slate-200">
                        {c.assignedRoom ? formatCurrency(c.assignedRoom.monthlyFee) : '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        {c.paymentSummary?.totalPending > 0 ? (
                          <span className="font-bold text-rose-600 dark:text-rose-400">
                            {formatCurrency(c.paymentSummary.totalPending)}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            Cleared
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(c.joinDate)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDetailModal(c._id)}
                            title="View Payment History & Profile"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAssignModalCust(c);
                              setSelectedRoomId(c.assignedRoom?._id || '');
                            }}
                            title="Assign / Change Room"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
                          >
                            <BedDouble className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            title="Edit Customer"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            title="Delete Customer"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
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

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingCustomer ? `Edit ${editingCustomer.fullName}` : 'Add New Resident'}
        subtitle="Resident account credentials and room assignment"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveCustomer} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="input-field"
              placeholder="Aarav Sharma"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Email *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field"
              placeholder="aarav@resident.com"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Username (Optional)
            </label>
            <input
              type="text"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              className="input-field"
              placeholder="aarav"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Mobile Number *
            </label>
            <input
              type="text"
              required
              value={form.mobileNumber}
              onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
              className="input-field"
              placeholder="9876543210"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Emergency Contact
            </label>
            <input
              type="text"
              value={form.emergencyContact}
              onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
              className="input-field"
              placeholder="Parent / Guardian Name & Phone"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Join Date
            </label>
            <input
              type="date"
              value={form.joinDate}
              onChange={(e) => setForm({ ...form, joinDate: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Permanent Address
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="input-field"
              placeholder="City, State"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Assigned Room
            </label>
            <select
              value={form.assignedRoomId}
              onChange={(e) => setForm({ ...form, assignedRoomId: e.target.value })}
              className="input-field"
            >
              <option value="">-- Unassigned --</option>
              {rooms.map((r) => {
                const isCurrent = editingCustomer?.assignedRoom?._id === r._id;
                const disabled = !isCurrent && (r.status === 'Maintenance' || r.availableBeds <= 0);
                return (
                  <option key={r._id} value={r._id} disabled={disabled}>
                    Room {r.roomNumber} (Floor {r.floorNumber} • {formatCurrency(r.monthlyFee)}/mo • {r.availableBeds}/{r.capacity} beds free)
                    {r.status === 'Maintenance' ? ' [Maintenance]' : ''}
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              {editingCustomer ? 'New Password (leave blank to keep)' : 'Password *'}
            </label>
            <input
              type="password"
              required={!editingCustomer}
              minLength={editingCustomer ? 0 : 6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="input-field"
              placeholder="Min 6 characters"
            />
          </div>

          <div className="mt-2 flex justify-end gap-3 sm:col-span-2">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              <Plus className="h-4 w-4" />
              {saving ? 'Saving...' : editingCustomer ? 'Update Customer' : 'Create Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign / Change Room Modal */}
      <Modal
        open={Boolean(assignModalCust)}
        onClose={() => setAssignModalCust(null)}
        title="Assign / Change Room"
        subtitle={assignModalCust ? `Resident: ${assignModalCust.fullName}` : ''}
      >
        <form onSubmit={handleAssignRoom} className="space-y-4">
          <p className="rounded-xl bg-indigo-50 p-3 text-xs text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
            Moving a resident automatically frees their previous bed and applies the new room&apos;s monthly fee to future billing cycles. Existing bills remain unchanged.
          </p>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Select Target Room
            </label>
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="input-field"
            >
              <option value="">-- Unassign from Room --</option>
              {rooms.map((r) => {
                const isCurrent = assignModalCust?.assignedRoom?._id === r._id;
                const disabled = !isCurrent && (r.status === 'Maintenance' || r.availableBeds <= 0);
                return (
                  <option key={r._id} value={r._id} disabled={disabled}>
                    Room {r.roomNumber} • Floor {r.floorNumber} • {formatCurrency(r.monthlyFee)}/mo ({r.availableBeds} bed free)
                  </option>
                );
              })}
            </select>
          </div>
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setAssignModalCust(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={assigning} className="btn-primary">
              {assigning ? 'Updating...' : 'Save Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer Payment History & Profile Modal */}
      <Modal
        open={Boolean(detailData)}
        onClose={() => setDetailData(null)}
        title={detailData?.customer?.fullName || 'Customer Profile & Payment History'}
        subtitle={detailData?.customer?.email || ''}
        maxWidth="max-w-3xl"
      >
        {detailLoading ? (
          <div className="py-10 text-center text-sm text-slate-500">Loading customer details...</div>
        ) : (
          detailData?.customer && (
            <div className="space-y-5">
              <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3 dark:bg-slate-800/60">
                <div>
                  <p className="text-xs text-slate-500">Assigned Room</p>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {detailData.customer.assignedRoom
                      ? `Room ${detailData.customer.assignedRoom.roomNumber} (${formatCurrency(
                          detailData.customer.assignedRoom.monthlyFee
                        )}/mo)`
                      : 'Unassigned'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Total Paid</p>
                  <p className="font-bold text-emerald-600">
                    {formatCurrency(detailData.summary.totalPaid)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Total Pending Fees</p>
                  <p className="font-bold text-rose-600">
                    {formatCurrency(detailData.summary.totalPending)}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="mb-2.5 text-sm font-bold text-slate-900 dark:text-white">
                  Monthly Payment History ({detailData.payments.length})
                </h4>
                {detailData.payments.length === 0 ? (
                  <p className="text-sm text-slate-500">No monthly bills generated yet.</p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800">
                        <tr>
                          <th className="px-3 py-2.5">Period</th>
                          <th className="px-3 py-2.5">Room</th>
                          <th className="px-3 py-2.5">Fee</th>
                          <th className="px-3 py-2.5">Paid</th>
                          <th className="px-3 py-2.5">Pending</th>
                          <th className="px-3 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {detailData.payments.map((p) => (
                          <tr key={p._id}>
                            <td className="px-3 py-2.5 font-medium">
                              {formatBillingPeriod(p.billingMonth, p.billingYear)}
                            </td>
                            <td className="px-3 py-2.5 font-mono">{p.roomNumber}</td>
                            <td className="px-3 py-2.5">{formatCurrency(p.roomFee)}</td>
                            <td className="px-3 py-2.5 text-emerald-600">{formatCurrency(p.amountPaid)}</td>
                            <td className="px-3 py-2.5 font-semibold text-rose-600">
                              {formatCurrency(p.pendingAmount)}
                            </td>
                            <td className="px-3 py-2.5">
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
          )
        )}
      </Modal>

      {/* Delete Customer Confirm Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteCustomer}
        loading={deleting}
        title="Delete Customer Account"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.fullName}? Their assigned room bed will be freed immediately, while all historical payment and billing records will be preserved for financial auditing.`
            : ''
        }
      />
    </AdminLayout>
  );
};
