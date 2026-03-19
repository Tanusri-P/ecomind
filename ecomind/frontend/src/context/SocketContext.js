import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      if (socket) { socket.disconnect(); setSocket(null); }
      return;
    }

    const token = localStorage.getItem('token');
    const newSocket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => console.log('🔌 Socket connected'));
    newSocket.on('disconnect', () => console.log('🔌 Socket disconnected'));

    newSocket.on('new_announcement', (data) => {
      toast(data.title, { icon: '📢', duration: 5000 });
    });

    newSocket.on('points_update', (data) => {
      toast.success(`+${data.pointsEarned} eco points earned! 🌱`, { duration: 3000 });
    });

    newSocket.on('level_up', (data) => {
      toast.success(`🎉 Level Up! You are now ${data.newLevel}!`, { duration: 6000 });
    });

    newSocket.on('request_status_update', (data) => {
      const messages = {
        accepted: '✅ Your pickup request was accepted!',
        on_the_way: '🚛 Collector is on the way!',
        completed: '✅ Pickup completed! Check your eco points.',
        cancelled: '❌ Pickup was cancelled.',
        rejected: '❌ Pickup request was rejected.'
      };
      if (messages[data.status]) toast(messages[data.status], { duration: 5000 });
      setUnreadCount(c => c + 1);
    });

    newSocket.on('new_pickup_request', () => {
      toast('📦 New waste pickup request nearby!', { icon: '♻️', duration: 4000 });
      setUnreadCount(c => c + 1);
    });

    newSocket.on('account_status_update', (data) => {
      if (data.isApproved) toast.success('Your collector account has been approved!', { duration: 6000 });
    });

    setSocket(newSocket);
    return () => newSocket.disconnect();
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, notifications, unreadCount, setUnreadCount }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
