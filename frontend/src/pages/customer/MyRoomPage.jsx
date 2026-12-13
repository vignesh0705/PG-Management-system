import { useEffect, useState } from 'react';
import { BedDouble, Box, CheckCircle2, IndianRupee, Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { PGBuildingCanvas } from '../../components/three/PGBuildingCanvas';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/formatters';

export const MyRoomPage = () => {
  const { theme } = useTheme();
  const [rooms, setRooms] = useState([]);
  const [myRoom, setMyRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exploded, setExploded] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/rooms/building-3d');
        const allRooms = data.data.rooms || [];
        setRooms(allRooms);
        const mine = allRooms.find((r) => r.isMyRoom) || null;
        setMyRoom(mine);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load room details'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <CustomerLayout title="My Assigned Room & 3D View">
      <div className="space-y-6">
        {loading ? (
          <div className="card p-12 text-center text-sm text-slate-500">
            Loading your room & 3D building view...
          </div>
        ) : !myRoom ? (
          <div className="card p-12 text-center">
            <BedDouble className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
              No Room Assigned Yet
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Please reach out to the PG Administrator to assign your bed.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* My Room Details Card */}
            <div className="card space-y-5 p-6 lg:col-span-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Your Assigned Room
                  </span>
                  <h2 className="mt-0.5 text-3xl font-extrabold text-slate-900 dark:text-white">
                    Room {myRoom.roomNumber}
                  </h2>
                </div>
                <StatusBadge status={myRoom.myPaymentStatus} />
              </div>

              <div className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 p-4 text-white">
                <p className="text-xs text-emerald-100">Monthly Room Fee</p>
                <p className="mt-1 flex items-center gap-1 text-2xl font-extrabold">
                  <IndianRupee className="h-5 w-5" />
                  {formatCurrency(myRoom.monthlyFee)}/month
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <p className="text-xs text-slate-500">Floor</p>
                  <p className="mt-0.5 flex items-center gap-1.5 font-bold">
                    <Layers className="h-4 w-4 text-emerald-600" />
                    Floor {myRoom.floorNumber}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <p className="text-xs text-slate-500">Room Type</p>
                  <p className="mt-0.5 font-bold">{myRoom.roomType}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <p className="text-xs text-slate-500">Room Capacity</p>
                  <p className="mt-0.5 font-bold">{myRoom.capacity} Bed(s)</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                  <p className="text-xs text-slate-500">Occupied Beds</p>
                  <p className="mt-0.5 font-bold">
                    {myRoom.occupiedBeds} / {myRoom.capacity}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Included Amenities
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(myRoom.amenities || []).map((am) => (
                    <span
                      key={am}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {am}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Scoped 3D Building Canvas highlighting ONLY the customer's room */}
            <div className="card flex flex-col overflow-hidden lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    3D Building Location — Room {myRoom.roomNumber} (Floor {myRoom.floorNumber})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Your room is highlighted in emerald green. Drag to rotate or scroll to zoom.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setExploded((v) => !v)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Box className="h-3.5 w-3.5" />
                  {exploded ? 'Compact View' : 'Exploded Cutaway'}
                </button>
              </div>
              <div className="h-[480px] w-full">
                <PGBuildingCanvas
                  rooms={rooms}
                  selectedFloor={String(myRoom.floorNumber)}
                  exploded={exploded}
                  selectedRoomId={myRoom._id}
                  onSelectRoom={() => {}}
                  isCustomerView={true}
                  isDark={theme === 'dark'}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
};
