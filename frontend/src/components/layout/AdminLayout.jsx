import {
  AlertCircle,
  BarChart3,
  BedDouble,
  Box,
  CreditCard,
  IndianRupee,
  LayoutDashboard,
  Settings,
  Users,
} from 'lucide-react';
import { AppShell } from './AppShell';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: '3D Building View', to: '/admin/building-3d', icon: Box },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Rooms', to: '/admin/rooms', icon: BedDouble },
  { label: 'Room Fee Management', to: '/admin/room-fees', icon: IndianRupee },
  { label: 'Payments', to: '/admin/payments', icon: CreditCard },
  { label: 'Pending Payments', to: '/admin/pending-payments', icon: AlertCircle },
  { label: 'Reports', to: '/admin/reports', icon: BarChart3 },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

export const AdminLayout = ({ title, children }) => (
  <AppShell
    title={title}
    portalLabel="Admin Portal"
    navItems={ADMIN_NAV}
    accentClass="from-indigo-600 to-violet-600"
  >
    {children}
  </AppShell>
);
