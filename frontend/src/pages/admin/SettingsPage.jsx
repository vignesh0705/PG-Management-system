import { Moon, ShieldCheck, Sun } from 'lucide-react';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export const SettingsPage = () => {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();

  return (
    <AdminLayout title="Settings">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="card p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Administrator Profile
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configured securely via server environment variables
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 dark:bg-slate-800/60">
            <div>
              <p className="text-xs text-slate-500">Administrator Name</p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                {user?.fullName}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Administrator Email</p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">{user?.email}</p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Appearance & Theme
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Switch between light and dark workspace modes
          </p>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                theme === 'light'
                  ? 'border-indigo-500 bg-indigo-50/70 text-indigo-900 dark:bg-indigo-950/40 dark:text-white'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
              }`}
            >
              <Sun className="h-5 w-5 text-amber-500" />
              <div>
                <p className="text-sm font-bold">Light Mode</p>
                <p className="text-xs text-slate-500">Crisp daylight interface</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                theme === 'dark'
                  ? 'border-indigo-500 bg-indigo-50/70 text-indigo-900 dark:bg-indigo-950/60 dark:text-white'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
              }`}
            >
              <Moon className="h-5 w-5 text-indigo-400" />
              <div>
                <p className="text-sm font-bold">Dark Mode</p>
                <p className="text-xs text-slate-500">Low-glare studio theme</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
