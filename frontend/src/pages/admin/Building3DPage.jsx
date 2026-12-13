import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  Box,
  Compass,
  CreditCard,
  IndianRupee,
  Layers,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { PGBuildingCanvas } from '../../components/three/PGBuildingCanvas';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/formatters';

export const Building3DPage = () => {
  const { theme } = useTheme();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFloor, setSelectedFloor] = useState('all');
  const [exploded, setExploded] = useState(true);
  const [cameraPreset, setCameraPreset] = useState('isometric');
  const [selectedRoom, setSelectedRoom] = useState(null);

  const loadBuilding = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/rooms/building-3d');
      const fetched = data.data.rooms || [];
      setRooms(fetched);
      if (fetched.length > 0 && !selectedRoom) {
        setSelectedRoom(fetched[0]);
      } else if (selectedRoom) {
        const refreshed = fetched.find((r) => r._id === selectedRoom._id);
        setSelectedRoom(refreshed || null);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load 3D building data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBuilding();
  }, [loadBuilding]);

  const floors = Array.from(new Set(rooms.map((r) => r.floorNumber))).sort((a, b) => a - b);

  return (
    <AdminLayout title="Interactive 3D Building Simulation">
      <div className="space-y-4">
        {/* Control Bar */}
        <div className="card flex flex-wrap items-center justify-between gap-3 p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <Layers className="h-4 w-4 text-indigo-500" />
              Floor:
            </span>
            <button
              type="button"
              onClick={() => setSelectedFloor('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                selectedFloor === 'all'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              All Floors
            </button>
            {floors.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setSelectedFloor(String(f))}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  selectedFloor === String(f)
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Floor {f}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setExploded((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                exploded
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Box className="mr-1.5 inline h-3.5 w-3.5" />
              {exploded ? 'Exploded Cutaway: ON' : 'Compact View'}
            </button>

            <div className="flex items-center rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
              {[
                { id: 'isometric', label: '3D Iso' },
                { id: 'front', label: 'Front' },
                { id: 'top', label: 'Top' },
              ].map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setCameraPreset(cam.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    cameraPreset === cam.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={loadBuilding}
              className="btn-secondary px-3 py-1.5 text-xs"
              title="Sync with MongoDB"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync
            </button>
          </div>
        </div>

        {/* Color Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-4">
            {[
              { label: 'Available', color: 'bg-emerald-500' },
              { label: 'Partially Occupied', color: 'bg-blue-500' },
              { label: 'Fully Occupied', color: 'bg-rose-500' },
              { label: 'Maintenance', color: 'bg-amber-500' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
                <span className={`h-3 w-3 rounded-full ${item.color}`} />
                {item.label}
              </div>
            ))}
          </div>
          <p className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <Compass className="h-3.5 w-3.5" />
            Drag to rotate • Scroll to zoom • Click any room to inspect
          </p>
        </div>

        {/* 3D Canvas + Side Inspection Drawer */}
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="card relative h-[560px] overflow-hidden lg:col-span-8">
            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                Loading 3D building simulation...
              </div>
            ) : rooms.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  No rooms configured yet.
                </p>
                <Link to="/admin/rooms" className="btn-primary text-xs">
                  Create Rooms to Populate 3D View
                </Link>
              </div>
            ) : (
              <PGBuildingCanvas
                rooms={rooms}
                selectedFloor={selectedFloor}
                exploded={exploded}
                selectedRoomId={selectedRoom?._id}
                onSelectRoom={setSelectedRoom}
                cameraPreset={cameraPreset}
                isDark={theme === 'dark'}
              />
            )}
          </div>

          {/* Room Details Panel */}
          <div className="card flex flex-col justify-between p-5 lg:col-span-4">
            {!selectedRoom ? (
              <div className="flex h-full flex-col items-center justify-center py-16 text-center text-sm text-slate-500">
                <Box className="mb-3 h-10 w-10 text-slate-300 dark:text-slate-700" />
                Click any room in the 3D building to inspect occupancy, monthly fee, and resident payment status.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Floor {selectedRoom.floorNumber} • {selectedRoom.roomType}
                    </span>
                    <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                      Room {selectedRoom.roomNumber}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={selectedRoom.status} />
                    <button
                      type="button"
                      onClick={() => setSelectedRoom(null)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Monthly Fee Highlight */}
                <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-4 text-white">
                  <div>
                    <p className="text-xs text-indigo-100">Monthly Room Fee</p>
                    <p className="text-2xl font-extrabold">
                      {formatCurrency(selectedRoom.monthlyFee)}
                    </p>
                  </div>
                  <IndianRupee className="h-8 w-8 text-white/30" />
                </div>

                {/* Bed Capacity Metrics */}
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/70">
                  <div>
                    <p className="text-[11px] text-slate-500">Capacity</p>
                    <p className="text-lg font-bold text-slate-900 dark:text-white">
                      {selectedRoom.capacity}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Occupied</p>
                    <p className="text-lg font-bold text-blue-600">
                      {selectedRoom.occupiedBeds}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Available</p>
                    <p className="text-lg font-bold text-emerald-600">
                      {selectedRoom.availableBeds}
                    </p>
                  </div>
                </div>

                {/* Assigned Customers + Payment Status */}
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Users className="h-3.5 w-3.5" />
                    Assigned Customers ({selectedRoom.occupants?.length || 0})
                  </h3>
                  {!selectedRoom.occupants?.length ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500 dark:border-slate-700">
                      No residents currently assigned to this room.
                    </p>
                  ) : (
                    <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                      {selectedRoom.occupants.map((occ) => (
                        <div
                          key={occ._id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 p-2.5 text-xs dark:border-slate-800"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900 dark:text-white">
                              {occ.fullName}
                            </p>
                            <p className="truncate text-slate-500">{occ.mobileNumber}</p>
                          </div>
                          <StatusBadge
                            status={occ.currentMonthPayment?.paymentStatus || 'No Bill Yet'}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Direct Management Navigation Links */}
                <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <Link
                    to="/admin/rooms"
                    className="btn-secondary justify-center py-2 text-xs"
                  >
                    <BedDouble className="h-3.5 w-3.5" />
                    Manage Room
                  </Link>
                  <Link
                    to="/admin/room-fees"
                    className="btn-primary justify-center py-2 text-xs"
                  >
                    <IndianRupee className="h-3.5 w-3.5" />
                    Update Fee
                  </Link>
                  <Link
                    to="/admin/payments"
                    className="btn-secondary col-span-2 justify-center py-2 text-xs"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    Go to Room Payments
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
