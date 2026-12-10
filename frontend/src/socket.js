import { io } from 'socket.io-client';
import { API_URL } from './api';

// One shared socket. Pages just subscribe with socket.on(...)
export const socket = io(API_URL, { autoConnect: false });

export const connectSocket = (token) => {
  socket.auth = { token };
  socket.disconnect().connect();
};
export const disconnectSocket = () => socket.disconnect();
