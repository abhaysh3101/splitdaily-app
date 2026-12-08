import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, BellRing, IndianRupee } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { enablePushNotifications, sendTestPush } from '../utils/push';
import { playNotificationSound } from '../utils/sound';

export default function ActivityPage() {
  const navigate = useNavigate();
  const { notifications, unreadCount, fetchNotifications, markAllRead, markOneRead, showToast } = useAuth();

  useEffect(() => {
    fetchNotifications(false);
  }, [fetchNotifications]);

  const handleTestPush = async () => {
    try {
      await enablePushNotifications();
      playNotificationSound();
      await sendTestPush();
      showToast('Test notification sent to your mobile bar!');
      fetchNotifications(false);
    } catch (err) {
      playNotificationSound();
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Alerts & Activity</h1>
          <p className="text-xs text-slate-500">
            {unreadCount > 0 ? `${unreadCount} unread notifications` : 'All caught up'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleTestPush}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold border border-amber-200"
          >
            <BellRing className="w-3.5 h-3.5" />
            Test Alert
          </button>

          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Read All
            </button>
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-100">
          <Bell className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-600">No notifications yet</p>
          <p className="text-xs text-slate-400 mt-1">
            When someone adds an expense you owe, it will appear here and in your phone bar.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <button
              key={n._id}
              onClick={() => {
                if (!n.isRead) markOneRead(n._id);
                if (n.link && n.link !== '/activity') navigate(n.link);
              }}
              className={`w-full flex items-start gap-3 p-4 rounded-3xl border text-left transition ${
                n.isRead
                  ? 'bg-white border-slate-100'
                  : 'bg-emerald-50/70 border-emerald-200 shadow-xs'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  n.type === 'expense_added'
                    ? 'bg-rose-100 text-rose-600'
                    : n.type === 'settlement'
                    ? 'bg-emerald-100 text-emerald-600'
                    : 'bg-sky-100 text-sky-600'
                }`}
              >
                <IndianRupee className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900 truncate">{n.title}</p>
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />}
                </div>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {new Date(n.createdAt).toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
