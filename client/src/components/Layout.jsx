import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Users,
  Bell,
  ShieldCheck,
  Plus,
  Volume2,
  VolumeX,
  LogOut,
  BellRing,
  Sparkles,
  UserCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isSoundEnabled, setSoundEnabled, playNotificationSound } from '../utils/sound';
import { enablePushNotifications, getPushStatus, sendTestPush } from '../utils/push';
import AddExpenseModal from './AddExpenseModal';

export default function Layout({ children, onExpenseAdded }) {
  const { user, logout, unreadCount, toast, showToast } = useAuth();
  const navigate = useNavigate();
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const [pushState, setPushState] = useState('prompt');
  const [showAddExpense, setShowAddExpense] = useState(false);

  useEffect(() => {
    getPushStatus().then(setPushState).catch(() => {});
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playNotificationSound();
    showToast(next ? 'Notification sound enabled' : 'Sound muted');
  };

  const handleEnablePush = async () => {
    try {
      await enablePushNotifications();
      setPushState('subscribed');
      playNotificationSound();
      await sendTestPush();
      showToast('Mobile bar notifications enabled!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const navItems = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/groups', label: 'Groups', icon: Users },
    { to: '/activity', label: 'Alerts', icon: Bell, badge: unreadCount },
  ];

  if (user?.role === 'superadmin') {
    navItems.push({ to: '/admin', label: 'Admin', icon: ShieldCheck });
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24 sm:pb-8">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/70">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-left min-w-0"
          >
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-black shadow-sm shadow-emerald-600/30 shrink-0">
              ₹
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-slate-900 tracking-tight text-base block leading-none truncate">
                SplitDaily
              </span>
              <span className="text-[11px] font-medium text-slate-400 block truncate">
                Hi, {user?.name?.split(' ')[0]}
              </span>
            </div>
          </button>

          {/* Desktop Nav */}
          <nav className="hidden sm:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                  {item.badge > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold bg-rose-500 text-white rounded-full leading-none">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {pushState !== 'subscribed' && pushState !== 'unsupported' && (
              <button
                onClick={handleEnablePush}
                title="Enable Mobile Bar Notifications"
                className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold border border-amber-200 transition"
              >
                <BellRing className="w-3.5 h-3.5 animate-pulse" />
                <span className="hidden sm:inline">Enable Alerts</span>
              </button>
            )}

            <button
              onClick={toggleSound}
              title={soundOn ? 'Mute notification sound' : 'Unmute notification sound'}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition"
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              onClick={() => navigate('/profile')}
              title="My Profile"
              className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-emerald-600 transition"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-7 h-7 rounded-full object-cover border border-slate-200"
                />
              ) : (
                <UserCircle className="w-5 h-5" />
              )}
            </button>

            <button
              onClick={logout}
              title="Logout"
              className="p-2 rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-sm">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold text-white animate-slide-up ${
              toast.type === 'error' ? 'bg-rose-600' : 'bg-slate-900'
            }`}
          >
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 pt-4">{children}</main>

      {/* Desktop Floating Action Button */}
      <button
        onClick={() => setShowAddExpense(true)}
        className="hidden sm:flex fixed bottom-6 right-6 z-40 items-center gap-2 px-5 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xl shadow-emerald-600/30 active:scale-95 transition"
      >
        <Plus className="w-5 h-5" />
        Add Expense
      </button>

      {/* Mobile Bottom Navigation */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe">
        <div className="flex items-center justify-around px-2 pt-1.5">
          {navItems.slice(0, 2).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold ${
                    isActive ? 'text-emerald-600' : 'text-slate-500'
                  }`
                }
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </NavLink>
            );
          })}

          {/* Center Quick Add Button */}
          <button
            onClick={() => setShowAddExpense(true)}
            className="-mt-6 w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/35 active:scale-90 transition"
            aria-label="Add Expense"
          >
            <Plus className="w-7 h-7" />
          </button>

          {navItems.slice(2).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold ${
                    isActive ? 'text-emerald-600' : 'text-slate-500'
                  }`
                }
              >
                <Icon className="w-5 h-5" />
                {item.label}
                {item.badge > 0 && (
                  <span className="absolute top-0 right-1.5 min-w-[16px] h-4 px-1 text-[10px] font-bold bg-rose-500 text-white rounded-full flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {showAddExpense && (
        <AddExpenseModal
          onClose={() => setShowAddExpense(false)}
          onAdded={() => {
            setShowAddExpense(false);
            if (onExpenseAdded) onExpenseAdded();
          }}
        />
      )}
    </div>
  );
}
