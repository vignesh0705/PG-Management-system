import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Edit3,
  Eye,
  IndianRupee,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Modal } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/formatters';

const EMPTY_ROOM = {
  roomNumber: '',
  floorNumber: 1,
  roomType: 'Double',
  capacity: 2,
  monthlyFee: 6000,
  status: 'Available',
  amenities: 'WiFi, Bed & Mattress, Wardrobe',
  notes: '',
};

export const RoomsPage = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [floorFilter, setFloorFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [form, setForm] = useState(EMPTY_ROOM);
  const [saving, setSaving] = useState(false);

  const [detailData, setDetailData] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/rooms', {
        params: {
          search: search || undefined,
          floorNumber: floorFilter !== '' ? floorFilter : undefined,
          status: statusFilter !== 'All' ? statusFilter : undefined,
        },
      });
      setRooms(data.data.rooms);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to fetch rooms'));
    } finally {
      setLoading(false);
    }
  }, [search, floorFilter, statusFilter]);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const openCreate = () => {
    setEditingRoom(null);
    setForm(EMPTY_ROOM);
    setFormOpen(true);
  };

  const openEdit = (room) => {
    setEditingRoom(room);
    setForm({
      roomNumber: room.roomNumber,
      floorNumber: room.floorNumber,
      roomType: room.roomType,
      capacity: room.capacity,
      monthlyFee: room.monthlyFee,
      status: room.status,
      amenities: (room.amenities || []).join(', '),
      notes: room.notes || '',
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        floorNumber: Number(form.floorNumber),
        capacity: Number(form.capacity),
        monthlyFee: Number(form.monthlyFee),
        amenities: form.amenities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (editingRoom) {
        await api.put(`/rooms/${editingRoom._id}`, payload);
        toast.success(`Room ${payload.roomNumber} updated`);
      } else {
        await api.post('/rooms', payload);
        toast.success(`Room ${payload.roomNumber} created`);
      }
      setFormOpen(false);
      loadRooms();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save room'));
    } finally {
      setSaving(false);
    }
  };

  const openRoomDetails = async (roomId) => {
    try {
      const { data } = await api.get(`/rooms/${roomId}`);
      setDetailData(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load room details'));
    }
  };

  const handleDeleteRoom = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/rooms/${deleteTarget._id}`);
      toast.success(data.message);
      setDeleteTarget(null);
      loadRooms();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete room'));
    } finally {
      setDeleting(false);
    }
  };

  const uniqueFloors = Array.from(new Set(rooms.map((r) => r.floorNumber))).sort((a, b) => a - b);

  return (
    <AdminLayout title="Room Management">
      <div className="space-y-6">
        <div className="card flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] max-w-xs flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search room number..."
                className="input-field pl-10"
              />
            </div>

            <select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              className="input-field w-auto"
            >
              <option value="">All Floors</option>
              {uniqueFloors.map((f) => (
                <option key={f} value={f}>
                  Floor {f}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field w-auto"
            >
              <option value="All">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Partially Occupied">Partially Occupied</option>
              <option value="Full">Full</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>

          <div className="flex items-center gap-2.5">
            <Link to="/admin/building-3d" className="btn-secondary">
              <Box className="h-4 w-4" />
              3D View
            </Link>
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              Create Room
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <div className="card p-12 text-center text-sm text-slate-500">
            No rooms match your filter criteria.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {rooms.map((room) => (
              <div
                key={room._id}
                className="card flex flex-col justify-between p-5 transition hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Floor {room.floorNumber} • {room.roomType}
                      </span>
                      <h3 className="mt-0.5 text-xl font-extrabold text-slate-900 dark:text-white">
                        Room {room.roomNumber}
                      </h3>
                    </div>
                    <StatusBadge status={room.status} />
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/70">
                    <div>
                      <p className="text-[11px] text-slate-500">Capacity</p>
                      <p className="font-bold text-slate-900 dark:text-white">{room.capacity}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Occupied</p>
                      <p className="font-bold text-blue-600">{room.occupiedBeds}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Available</p>
                      <p className="font-bold text-emerald-600">{room.availableBeds}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">Monthly Fee</span>
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {formatCurrency(room.monthlyFee)}/mo
                    </span>
                  </div>

                  {room.occupants?.length > 0 && (
                    <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                        <Users className="h-3.5 w-3.5" />
                        Occupants ({room.occupants.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {room.occupants.map((occ) => (
                          <span
                            key={occ._id}
                            className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            {occ.fullName}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openRoomDetails(room._id)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Details
                  </button>
                  <div className="flex items-center gap-1.5">
                    <Link
                      to="/admin/room-fees"
                      title="Manage Room Fees"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-600 dark:hover:bg-slate-800"
                    >
                      <IndianRupee className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEdit(room)}
                      title="Edit Room"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(room)}
                      disabled={room.occupiedBeds > 0}
                      title={
                        room.occupiedBeds > 0
                          ? 'Cannot delete occupied room'
                          : 'Delete vacant room'
                      }
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Room Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingRoom ? `Edit Room ${editingRoom.roomNumber}` : 'Create New Room'}
        subtitle="Configure capacity, floor, type, and monthly rent"
      >
        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Room Number *
            </label>
            <input
              type="text"
              required
              value={form.roomNumber}
              onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
              className="input-field"
              placeholder="105"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Floor Number *
            </label>
            <input
              type="number"
              min="0"
              max="50"
              required
              value={form.floorNumber}
              onChange={(e) => setForm({ ...form, floorNumber: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Room Type *
            </label>
            <select
              value={form.roomType}
              onChange={(e) => setForm({ ...form, roomType: e.target.value })}
              className="input-field"
            >
              <option value="Single">Single</option>
              <option value="Double">Double</option>
              <option value="Triple">Triple</option>
              <option value="Four Sharing">Four Sharing</option>
              <option value="Suite">Suite</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Bed Capacity *
            </label>
            <input
              type="number"
              min="1"
              max="20"
              required
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Monthly Room Fee (₹) *
            </label>
            <input
              type="number"
              min="0"
              required
              value={form.monthlyFee}
              onChange={(e) => setForm({ ...form, monthlyFee: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Status Mode
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="input-field"
            >
              <option value="Available">Auto (Based on Occupancy)</option>
              <option value="Maintenance">Maintenance (Vacant Only)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Amenities (comma-separated)
            </label>
            <input
              type="text"
              value={form.amenities}
              onChange={(e) => setForm({ ...form, amenities: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Notes
            </label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="input-field"
              placeholder="Corner balcony room..."
            />
          </div>

          <div className="mt-2 flex justify-end gap-3 sm:col-span-2">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingRoom ? 'Update Room' : 'Create Room'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Room Detail Modal */}
      <Modal
        open={Boolean(detailData)}
        onClose={() => setDetailData(null)}
        title={detailData ? `Room ${detailData.room.roomNumber} Overview` : ''}
        subtitle={
          detailData
            ? `Floor ${detailData.room.floorNumber} • ${detailData.room.roomType} • ${formatCurrency(
                detailData.room.monthlyFee
              )}/month`
            : ''
        }
        maxWidth="max-w-2xl"
      >
        {detailData && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
              <StatusBadge status={detailData.room.status} />
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Capacity: {detailData.room.capacity} • Occupied: {detailData.room.occupiedBeds} • Available:{' '}
                {detailData.room.availableBeds}
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">
                Assigned Residents ({detailData.room.occupants.length})
              </h4>
              {detailData.room.occupants.length === 0 ? (
                <p className="text-sm text-slate-500">This room is currently vacant.</p>
              ) : (
                <div className="space-y-2">
                  {detailData.room.occupants.map((occ) => (
                    <div
                      key={occ._id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {occ.fullName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {occ.mobileNumber} • Joined {formatDate(occ.joinDate)}
                        </p>
                      </div>
                      <StatusBadge
                        status={occ.currentMonthPayment?.paymentStatus || 'No Bill Yet'}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {detailData.feeHistory?.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">
                  Fee Change History
                </h4>
                <div className="space-y-1.5 text-xs">
                  {detailData.feeHistory.map((h) => (
                    <div
                      key={h._id}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60"
                    >
                      <span>
                        {formatCurrency(h.oldFee)} → <strong>{formatCurrency(h.newFee)}</strong> ({h.reason})
                      </span>
                      <span className="text-slate-500">{formatDate(h.updatedDate)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteRoom}
        loading={deleting}
        title="Delete Vacant Room"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete Room ${deleteTarget.roomNumber}?`
            : ''
        }
      />
    </AdminLayout>
  );
};
