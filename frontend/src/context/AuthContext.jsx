import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';
import { socket, connectSocket, disconnectSocket } from '../socket';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [college, setCollege] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('token'));

  const apply = ({ token, user, college }) => {
    if (token) localStorage.setItem('token', token);
    setUser(user);
    setCollege(college);
  };

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api.get('/auth/me')
      .then((r) => { setUser(r.data.user); setCollege(r.data.college); })
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user) connectSocket(localStorage.getItem('token'));
    else disconnectSocket();
  }, [user?.id]);

  useEffect(() => {
    const h = (c) => setCollege(c);
    socket.on('college:updated', h);
    return () => socket.off('college:updated', h);
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    apply(data);
    return data.user;
  };
  const signup = async (body) => {
    const { data } = await api.post('/auth/signup', body);
    apply(data);
    return data.user;
  };
  const registerCollege = async (body) => {
    const { data } = await api.post('/colleges/register', body);
    apply(data);
    return data;
  };
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setCollege(null);
  };

  return (
    <AuthContext.Provider value={{ user, college, loading, login, signup, registerCollege, logout, setCollege }}>
      {children}
    </AuthContext.Provider>
  );
}
