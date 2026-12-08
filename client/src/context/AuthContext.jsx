import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api, getToken, setToken } from '../utils/api';
import { playNotificationSound } from '../utils/sound';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [toast, setToast] = useState(null);
  const prevUnreadRef = useRef(0);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((curr) => (curr && Date.now() - curr.id >= 3400 ? null : curr));
    }, 3500);
  }, []);

  const fetchNotifications = useCallback(async (playChimeOnIncrease = true) => {
    if (!getToken()) return;
    try {
      const data = await api('/notifications');
      setNotifications(data.notifications || []);
      const newCount = data.unreadCount || 0;
      if (playChimeOnIncrease && newCount > prevUnreadRef.current && data.notifications?.[0]) {
        playNotificationSound();
        showToast(data.notifications[0].title, 'info');
      }
      prevUnreadRef.current = newCount;
      setUnreadCount(newCount);
    } catch {
      // ignore background polling errors
    }
  }, [showToast]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    api('/auth/me')
      .then((data) => {
        setUser(data.user);
        fetchNotifications(false);
      })
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [fetchNotifications]);

  // Poll notifications every 15s for real-time in-app chime + badge
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => fetchNotifications(true), 15000);
    return () => clearInterval(timer);
  }, [user, fetchNotifications]);

  const login = async (email, password) => {
    const data = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token);
    setUser(data.user);
    await fetchNotifications(false);
    return data.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
    prevUnreadRef.current = 0;
  };

  const updateUser = (updated) => {
    setUser(updated);
  };

  const markAllRead = async () => {
    await api('/notifications/read-all', { method: 'PATCH' });
    setUnreadCount(0);
    prevUnreadRef.current = 0;
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const markOneRead = async (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((c) => {
      const next = Math.max(0, c - 1);
      prevUnreadRef.current = next;
      return next;
    });
    try {
      await api(`/notifications/${id}/read`, { method: 'PATCH' });
    } catch {
      // ignore if request fails
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        updateUser,
        notifications,
        unreadCount,
        fetchNotifications,
        markAllRead,
        markOneRead,
        toast,
        showToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
