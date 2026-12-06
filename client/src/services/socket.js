import { io } from 'socket.io-client';
import { getStoredToken } from './api';

export function createSocketConnection() {
  const token = getStoredToken();
  const socketUrl = import.meta.env.VITE_SOCKET_URL || '/';

  return io(socketUrl, {
    auth: token ? { token } : undefined,
    withCredentials: true,
    transports: import.meta.env.PROD ? ['websocket'] : ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });
}
