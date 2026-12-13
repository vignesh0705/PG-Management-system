import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/layout/ProtectedRoute';

import { LandingPortalPage } from './pages/auth/LandingPortalPage';
import { AdminLoginPage } from './pages/auth/AdminLoginPage';
import { CustomerLoginPage } from './pages/auth/CustomerLoginPage';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { Building3DPage } from './pages/admin/Building3DPage';
import { CustomersPage } from './pages/admin/CustomersPage';
import { RoomsPage } from './pages/admin/RoomsPage';
import { RoomFeesPage } from './pages/admin/RoomFeesPage';
import { PaymentsPage } from './pages/admin/PaymentsPage';
import { PendingPaymentsPage } from './pages/admin/PendingPaymentsPage';
import { ReportsPage } from './pages/admin/ReportsPage';
import { SettingsPage } from './pages/admin/SettingsPage';

import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage';
import { MyRoomPage } from './pages/customer/MyRoomPage';
import { MyPaymentsPage } from './pages/customer/MyPaymentsPage';
import { CustomerPaymentHistoryPage } from './pages/customer/CustomerPaymentHistoryPage';
import { MyProfilePage } from './pages/customer/MyProfilePage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                borderRadius: '12px',
                fontSize: '13px',
                fontWeight: 600,
              },
            }}
          />
          <Routes>
            {/* Public Portal & Logins */}
            <Route path="/" element={<LandingPortalPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/customer/login" element={<CustomerLoginPage />} />
            <Route path="/login" element={<CustomerLoginPage />} />

            {/* Admin Protected Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRole="admin">
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/building-3d"
              element={
                <ProtectedRoute allowedRole="admin">
                  <Building3DPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/customers"
              element={
                <ProtectedRoute allowedRole="admin">
                  <CustomersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/rooms"
              element={
                <ProtectedRoute allowedRole="admin">
                  <RoomsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/room-fees"
              element={
                <ProtectedRoute allowedRole="admin">
                  <RoomFeesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payments"
              element={
                <ProtectedRoute allowedRole="admin">
                  <PaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/pending-payments"
              element={
                <ProtectedRoute allowedRole="admin">
                  <PendingPaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute allowedRole="admin">
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute allowedRole="admin">
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            {/* Customer Protected Routes */}
            <Route
              path="/customer/dashboard"
              element={
                <ProtectedRoute allowedRole="customer">
                  <CustomerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/room"
              element={
                <ProtectedRoute allowedRole="customer">
                  <MyRoomPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/payments"
              element={
                <ProtectedRoute allowedRole="customer">
                  <MyPaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/history"
              element={
                <ProtectedRoute allowedRole="customer">
                  <CustomerPaymentHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/profile"
              element={
                <ProtectedRoute allowedRole="customer">
                  <MyProfilePage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
