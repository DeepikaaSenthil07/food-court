import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from './Navbar';
import { useAuth } from '../context/AuthContext';
import { socket } from '../socket';

// Live status alerts for students and faculty (in-app toast + browser notification if allowed)
function CustomerNotifier() {
  const { user } = useAuth();
  useEffect(() => {
    if (!['student', 'faculty'].includes(user.role)) return;
    const text = {
      preparing: (o) => `Order #${o.orderNumber} is being prepared`,
      ready: (o) => `Order #${o.orderNumber} is READY. Collect it now!`,
      cancelled: (o) => `Order #${o.orderNumber} was cancelled and refunded`,
    };
    const h = (o) => {
      const m = text[o.status]?.(o);
      if (!m) return;
      toast(m, { icon: o.status === 'ready' ? '✅' : o.status === 'cancelled' ? '⚠️' : '🍳', duration: o.status === 'ready' ? 10000 : 5000 });
      if ('Notification' in window && Notification.permission === 'granted') new Notification('Campus Food Court', { body: m });
    };
    socket.on('order:updated', h);
    return () => socket.off('order:updated', h);
  }, [user.role]);
  return null;
}

export default function Layout() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <CustomerNotifier />
      <main className="mx-auto max-w-6xl px-4 py-6 pb-28">
        <Outlet />
      </main>
    </div>
  );
}
