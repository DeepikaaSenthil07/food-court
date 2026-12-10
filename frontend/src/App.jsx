import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import api from './api';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import RegisterCollege from './pages/RegisterCollege';
import Menu from './pages/Menu';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import OrderTracking from './pages/OrderTracking';
import Profile from './pages/Profile';
import StaffOrders from './pages/StaffOrders';
import StaffMenu from './pages/StaffMenu';
import Feedback from './pages/Feedback';
import Reports from './pages/Reports';
import AdminOrders from './pages/AdminOrders';
import AdminStaff from './pages/AdminStaff';
import AdminSettings from './pages/AdminSettings';

function HomeRedirect() {
  const { user } = useAuth();
  const to = { student: '/menu', faculty: '/menu', staff: '/staff/orders', admin: '/reports' }[user.role];
  return <Navigate to={to} replace />;
}

export default function App() {
  // Wake the backend early (free hosting sleeps when idle)
  useEffect(() => { api.get('/health').catch(() => {}); }, []);

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/register-college" element={<RegisterCollege />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/home" element={<HomeRedirect />} />
          <Route path="/profile" element={<Profile />} />

          <Route element={<ProtectedRoute roles={['student', 'faculty']} />}>
            <Route path="/menu" element={<Menu />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/:id" element={<OrderTracking />} />
          </Route>

          <Route element={<ProtectedRoute roles={['staff', 'admin']} />}>
            <Route path="/staff/orders" element={<StaffOrders />} />
            <Route path="/staff/menu" element={<StaffMenu />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/feedback" element={<Feedback />} />
          </Route>

          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/admin/orders" element={<AdminOrders />} />
            <Route path="/admin/staff" element={<AdminStaff />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
