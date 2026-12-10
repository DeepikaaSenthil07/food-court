import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api';
import { socket } from '../socket';
import { beep } from '../utils';
import { useAuth } from './AuthContext';

const Ctx = createContext({ orders: [], pendingCount: 0, reload: () => {} });
export const useStaffOrders = () => useContext(Ctx);
const ACTIVE = ['pending', 'preparing', 'ready'];

export function StaffOrdersProvider({ children }) {
  const { user } = useAuth();
  const isStaff = !!user && ['staff', 'admin'].includes(user.role);
  const [orders, setOrders] = useState([]);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/orders/staff?scope=active');
      setOrders(data);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!isStaff) return setOrders([]);
    load();
    const onNew = (o) => {
      setOrders((p) => (p.some((x) => x._id === o._id) ? p : [...p, o]));
      toast.success(`New order #${o.orderNumber}`, { icon: '🔔' });
      beep();
    };
    const onUpd = (o) =>
      setOrders((p) => {
        if (!ACTIVE.includes(o.status)) return p.filter((x) => x._id !== o._id);
        return p.some((x) => x._id === o._id) ? p.map((x) => (x._id === o._id ? o : x)) : [...p, o];
      });
    socket.on('order:new', onNew);
    socket.on('order:updated', onUpd);
    socket.on('connect', load);
    return () => {
      socket.off('order:new', onNew);
      socket.off('order:updated', onUpd);
      socket.off('connect', load);
    };
  }, [isStaff, load]);

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  return <Ctx.Provider value={{ orders, pendingCount, reload: load }}>{children}</Ctx.Provider>;
}
