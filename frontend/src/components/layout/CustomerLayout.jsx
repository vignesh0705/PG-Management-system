import {
  BedDouble,
  CreditCard,
  History,
  LayoutDashboard,
  UserCircle,
} from 'lucide-react';
import { AppShell } from './AppShell';

const CUSTOMER_NAV = [
  { label: 'Dashboard', to: '/customer/dashboard', icon: LayoutDashboard },
  { label: 'My Room', to: '/customer/room', icon: BedDouble },
  { label: 'My Payments', to: '/customer/payments', icon: CreditCard },
  { label: 'Payment History', to: '/customer/history', icon: History },
  { label: 'My Profile', to: '/customer/profile', icon: UserCircle },
];

export const CustomerLayout = ({ title, children }) => (
  <AppShell
    title={title}
    portalLabel="Resident Portal"
    navItems={CUSTOMER_NAV}
    accentClass="from-emerald-600 to-teal-600"
  >
    {children}
  </AppShell>
);
