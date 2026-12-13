import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Box,
  Building2,
  CreditCard,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

export const LandingPortalPage = () => {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-indigo-50/40 to-emerald-50/30 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/30">
      {/* Decorative gradient orbs */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-400/20 blur-3xl dark:bg-indigo-600/15" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-600/15" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Havenly PG
            </span>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Smart Residence & 3D Management
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <Link
              to={user.role === 'admin' ? '/admin/dashboard' : '/customer/dashboard'}
              className="btn-primary text-xs sm:text-sm"
            >
              Go to Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white/80 text-slate-700 backdrop-blur transition hover:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-6 pb-20 pt-8 sm:pt-14">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-4 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Box className="h-3.5 w-3.5" />
            Interactive 3D Building & Automated Monthly Billing
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
            Modern Paying Guest Management,{' '}
            <span className="bg-gradient-to-r from-indigo-600 to-emerald-500 bg-clip-text text-transparent">
              Visualized in 3D
            </span>
          </h1>
          <p className="mt-4 text-base text-slate-600 sm:text-lg dark:text-slate-300">
            Choose your portal below to manage rooms, dynamic monthly fees, resident billing, and explore the interactive multi-floor 3D building twin.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {/* Customer Portal Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="card group relative overflow-hidden p-8 transition hover:border-emerald-300 hover:shadow-xl dark:hover:border-emerald-700"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25">
              <UserCheck className="h-7 w-7" />
            </div>
            <h2 className="mt-6 text-2xl font-bold text-slate-900 dark:text-white">
              Resident / Customer Portal
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              View your assigned room in interactive 3D, track monthly rent statements, check due dates, and inspect your complete payment history.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Personal room details & 3D floor locator
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Monthly fee status, partial payments & balance
              </li>
            </ul>
            <Link
              to="/customer/login"
              className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              Sign in as Resident
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </motion.div>

          {/* Admin Portal Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="card group relative overflow-hidden p-8 transition hover:border-indigo-300 hover:shadow-xl dark:hover:border-indigo-700"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <h2 className="mt-6 text-2xl font-bold text-slate-900 dark:text-white">
              Administrator Portal
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Full operational command center for room capacity, dynamic room fee revisions with audit history, monthly billing, and 3D building management.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                Live 3D multi-floor cutaway with room status & fees
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                Automated billing, partial payments & CSV/PDF reports
              </li>
            </ul>
            <Link
              to="/admin/login"
              className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Sign in as Administrator
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </motion.div>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            { icon: Box, title: '3D Cutaway Building', desc: 'Inspect every floor, bed capacity, and live room fees in Three.js.' },
            { icon: CreditCard, title: 'Immutable Fee Ledger', desc: 'Updating room fees applies to future cycles while locking past bills.' },
            { icon: ShieldCheck, title: 'Role-Isolated Security', desc: 'HTTP-only JWT cookies with strict Admin & Resident authorization.' },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="rounded-2xl border border-slate-200/70 bg-white/70 p-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/60">
                <Icon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{feat.title}</h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
