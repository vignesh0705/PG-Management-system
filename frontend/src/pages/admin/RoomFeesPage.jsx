import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, History, IndianRupee, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Modal } from '../../components/ui/Modal';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const RoomFeesPage = () => {
  const [rooms, setRooms] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoomFilter, setSelectedRoomFilter] = useState('');

  const [editRoom, setEditRoom] = useState(null);
  const [newFee, setNewFee] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [roomsRes, histRes] = await Promise.all([
        api.get('/rooms'),
        api.get('/rooms/fee-history', {
          params: selectedRoomFilter ? { roomId: selectedRoomFilter } : undefined,
        }),
      ]);
      setRooms(roomsRes.data.data.rooms);
      setHistory(histRes.data.data.feeHistory);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load room fee data'));
    } finally {
      setLoading(false);
    }
  }, [selectedRoomFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openFeeModal = (room) => {
    setEditRoom(room);
    setNewFee(String(room.monthlyFee));
    setReason('');
  };

  const handleUpdateFee = async (e) => {
    e.preventDefault();
    if (!editRoom) return;
    setSaving(true);
    try {
      const { data } = await api.patch(`/rooms/${editRoom._id}/fee`, {
        monthlyFee: Number(newFee),
        reason: reason || 'Scheduled monthly tariff revision',
      });
      toast.success(data.message);
      setEditRoom(null);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update room fee'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Room Fee Management">
      <div className="space-y-6">
        <div className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/80 p-4 text-xs text-indigo-900 sm:text-sm dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <div>
            <p className="font-bold">Protected Billing Integrity</p>
            <p className="mt-0.5 opacity-90">
              Updating a room&apos;s monthly fee automatically records an audit entry below and applies only to{' '}
              <strong>future billing cycles</strong>. Existing generated bills and past payment records retain their original fees.
            </p>
          </div>
        </div>

        {/* Current Room Fees Table */}
        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 p-5 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Current Room Monthly Fees
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure individual monthly rent tariffs per room
            </p>
          </div>

          {loading ? (
            <SkeletonTable rows={5} cols={6} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Room Number</th>
                    <th className="px-4 py-3">Floor</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Occupancy</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Current Monthly Fee</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rooms.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        Room {r.roomNumber}
                      </td>
                      <td className="px-4 py-3">Floor {r.floorNumber}</td>
                      <td className="px-4 py-3">{r.roomType}</td>
                      <td className="px-4 py-3">
                        {r.occupiedBeds} / {r.capacity} beds
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-4 py-3 text-base font-extrabold text-slate-900 dark:text-white">
                        {formatCurrency(r.monthlyFee)}/mo
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openFeeModal(r)}
                          className="btn-primary px-3 py-1.5 text-xs"
                        >
                          <IndianRupee className="h-3.5 w-3.5" />
                          Update Fee
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Fee Change History */}
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <History className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Room Fee Change History
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Complete audit trail of all monthly tariff revisions
                </p>
              </div>
            </div>

            <select
              value={selectedRoomFilter}
              onChange={(e) => setSelectedRoomFilter(e.target.value)}
              className="input-field w-auto text-xs"
            >
              <option value="">All Rooms</option>
              {rooms.map((r) => (
                <option key={r._id} value={r._id}>
                  Room {r.roomNumber}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <SkeletonTable rows={4} cols={6} />
          ) : history.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No fee revisions have been recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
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
                  {history.map((h) => {
                    const diff = h.newFee - h.oldFee;
                    return (
                      <tr key={h._id}>
                        <td className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          Room {h.roomNumber}
                        </td>
                        <td className="px-4 py-3 text-slate-500">{formatCurrency(h.oldFee)}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                            {formatCurrency(h.newFee)}
                            <span
                              className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                diff >= 0
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              }`}
                            >
                              {diff >= 0 ? `+${formatCurrency(diff)}` : formatCurrency(diff)}
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {formatDate(h.updatedDate)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {h.updatedByName}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                          {h.reason || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Update Fee Modal */}
      <Modal
        open={Boolean(editRoom)}
        onClose={() => setEditRoom(null)}
        title={editRoom ? `Update Fee — Room ${editRoom.roomNumber}` : ''}
        subtitle={
          editRoom
            ? `Floor ${editRoom.floorNumber} • ${editRoom.roomType} • Current: ${formatCurrency(
                editRoom.monthlyFee
              )}/month`
            : ''
        }
      >
        {editRoom && (
          <form onSubmit={handleUpdateFee} className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 text-sm dark:bg-slate-800/60">
              <span className="text-slate-500">Current Fee</span>
              <div className="flex items-center gap-2 font-bold">
                <span>{formatCurrency(editRoom.monthlyFee)}</span>
                <ArrowRight className="h-4 w-4 text-indigo-500" />
                <span className="text-indigo-600 dark:text-indigo-400">
                  {formatCurrency(Number(newFee || 0))}
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                New Monthly Fee (₹) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={newFee}
                onChange={(e) => setNewFee(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Reason for Revision
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Added AC / Annual tariff revision"
                className="input-field"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setEditRoom(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Updating...' : 'Save New Fee'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AdminLayout>
  );
};
