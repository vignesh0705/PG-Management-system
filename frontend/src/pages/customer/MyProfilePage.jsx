import { useEffect, useState } from 'react';
import { Lock, UserCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const MyProfilePage = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/customers/me/profile');
        setProfile(data.data.customer);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load profile'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await api.patch('/auth/change-password', { currentPassword, newPassword });
      toast.success('Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update password'));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <CustomerLayout title="My Profile">
      <div className="mx-auto max-w-3xl space-y-6">
        {loading ? (
          <div className="card p-10 text-center text-sm text-slate-500">Loading profile...</div>
        ) : (
          profile && (
            <>
              <div className="card p-6">
                <div className="flex items-center gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
                    <UserCircle className="h-8 w-8" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                      {profile.fullName}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {profile.email} {profile.username ? `• @${profile.username}` : ''}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-500">Mobile Number</p>
                    <p className="font-semibold">{profile.mobileNumber || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Emergency Contact</p>
                    <p className="font-semibold">{profile.emergencyContact || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Join Date</p>
                    <p className="font-semibold">{formatDate(profile.joinDate)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Assigned Room</p>
                    <p className="font-semibold">
                      {profile.assignedRoom
                        ? `Room ${profile.assignedRoom.roomNumber} (Floor ${profile.assignedRoom.floorNumber}) • ${formatCurrency(
                            profile.assignedRoom.monthlyFee
                          )}/mo`
                        : 'Unassigned'}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-slate-500">Address</p>
                    <p className="font-semibold">{profile.address || '—'}</p>
                  </div>
                </div>
              </div>

              <div className="card p-6">
                <div className="flex items-center gap-2.5">
                  <Lock className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Change Password
                  </h3>
                </div>
                <form onSubmit={handlePasswordChange} className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      New Password (min 6 chars)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    <button type="submit" disabled={savingPw} className="btn-primary bg-emerald-600 hover:bg-emerald-700">
                      {savingPw ? 'Updating...' : 'Update Password'}
                    </button>
                  </div>
                </form>
              </div>
            </>
          )
        )}
      </div>
    </CustomerLayout>
  );
};
