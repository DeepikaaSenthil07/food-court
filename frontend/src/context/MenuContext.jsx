import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api';
import { socket } from '../socket';
import { useAuth } from './AuthContext';

const MenuContext = createContext(null);
export const useMenu = () => useContext(MenuContext);

export function MenuProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/menu');
      setItems(data);
    } catch { /* handled by interceptor */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return setItems([]);
    load();
    const onItem = (it) => setItems((p) => (p.some((x) => x._id === it._id) ? p.map((x) => (x._id === it._id ? it : x)) : [...p, it]));
    const onRemoved = ({ id }) => setItems((p) => p.filter((x) => x._id !== id));
    socket.on('menu:item', onItem);
    socket.on('menu:removed', onRemoved);
    socket.on('connect', load); // resync after a reconnect
    return () => {
      socket.off('menu:item', onItem);
      socket.off('menu:removed', onRemoved);
      socket.off('connect', load);
    };
  }, [user?.id, load]);

  return <MenuContext.Provider value={{ items, loading, reload: load }}>{children}</MenuContext.Provider>;
}
