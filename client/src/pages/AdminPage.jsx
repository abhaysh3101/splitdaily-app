import { useState, useEffect, useCallback } from 'react';
import { UserPlus, ShieldCheck, Trash2, Power, KeyRound, X } from 'lucide-react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { playSuccessSound } from '../utils/sound';

export default function AdminPage() {
  const { user, showToast } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'user',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api('/admin/users')
      .then((d) => setUsers(d.users || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api('/admin/users', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      playSuccessSound();
      showToast(`User "${form.name}" created!`);
      setForm({ name: '', email: '', phone: '', password: '', role: 'user' });
      setShowCreate(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (u) => {
    try {
      await api(`/admin/users/${u._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      showToast(`${u.name} ${u.isActive ? 'deactivated' : 'activated'}`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const resetPassword = async (u) => {
    const newPass = window.prompt(`Enter new password for ${u.name} (min 6 chars):`);
    if (!newPass) return;
    try {
      await api(`/admin/users/${u._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ password: newPass }),
      });
      showToast(`Password updated for ${u.name}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteUser = async (u) => {
    if (!window.confirm(`Delete user "${u.name}" permanently?`)) return;
    try {
      await api(`/admin/users/${u._id}`, { method: 'DELETE' });
      showToast(`Deleted ${u.name}`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (user?.role !== 'superadmin') {
    return (
      <div className="bg-white rounded-3xl p-8 text-center">
        <p className="text-rose-600 font-bold">Superadmin access required.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            Superadmin Panel
          </h1>
          <p className="text-xs text-slate-500">Create & manage login accounts ({users.length} users)</p>
        </div>

        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20"
        >
          <UserPlus className="w-4 h-4" />
          New User
        </button>
      </div>

      {loading ? (
        <div className="h-32 rounded-3xl bg-slate-200 animate-pulse" />
      ) : (
        <div className="space-y-2.5">
          {users.map((u) => {
            const isSelf = u._id === user._id;
            return (
              <div
                key={u._id}
                className="bg-white rounded-3xl p-4 border border-slate-100 shadow-xs flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shrink-0"
                    style={{ backgroundColor: u.avatarColor || '#10b981' }}
                  >
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-slate-900 truncate">{u.name}</p>
                      {u.role === 'superadmin' && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                          Superadmin
                        </span>
                      )}
                      {!u.isActive && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                          Disabled
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {u.email} {u.phone ? `• ${u.phone}` : ''}
                    </p>
                  </div>
                </div>

                {!isSelf && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => resetPassword(u)}
                      title="Reset password"
                      className="p-2 rounded-xl text-slate-400 hover:text-amber-600 hover:bg-amber-50"
                    >
                      <KeyRound className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => toggleActive(u)}
                      title={u.isActive ? 'Deactivate user' : 'Activate user'}
                      className={`p-2 rounded-xl ${
                        u.isActive
                          ? 'text-emerald-600 hover:bg-emerald-50'
                          : 'text-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteUser(u)}
                      title="Delete user"
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Create New User</h2>
              <button onClick={() => setShowCreate(false)} className="p-2 rounded-full hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mb-3 p-3 rounded-xl bg-rose-50 text-rose-600 text-sm font-medium">{error}</div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm"
              />
              <input
                type="tel"
                placeholder="Phone Number (optional)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (min 6 characters)"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm"
              />
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm bg-white"
              >
                <option value="user">Normal User</option>
                <option value="superadmin">Superadmin</option>
              </select>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-600/25 disabled:opacity-60"
              >
                {saving ? 'Creating...' : 'Create User Account'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
