import { useState } from 'react';
import { X, ArrowRight, CheckCircle2 } from 'lucide-react';
import { api } from '../utils/api';
import { playSettleSound } from '../utils/sound';
import { useAuth } from '../context/AuthContext';

export default function SettleUpModal({ group, defaultFrom, defaultTo, defaultAmount, onClose, onSettled }) {
  const { showToast } = useAuth();
  const members = (group?.members || []).filter((m) => m.role !== 'superadmin');
  const [fromUser, setFromUser] = useState(defaultFrom || members[0]?._id || '');
  const [toUser, setToUser] = useState(defaultTo || members[1]?._id || members[0]?._id || '');
  const [amount, setAmount] = useState(defaultAmount ? String(defaultAmount) : '');
  const [settlementDate, setSettlementDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!fromUser || !toUser || fromUser === toUser) {
      return setError('Payer and receiver must be different people');
    }
    if (!num || num <= 0) {
      return setError('Enter a valid settlement amount');
    }

    setSaving(true);
    setError('');
    try {
      await api(`/settlements/group/${group._id}`, {
        method: 'POST',
        body: JSON.stringify({
          fromUser,
          toUser,
          amount: num,
          settlementDate,
          note,
        }),
      });
      playSettleSound();
      showToast(`Settled ₹${num}!`);
      onSettled();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Settle Up
          </h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm font-medium">{error}</div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Paid By</label>
              <select
                value={fromUser}
                onChange={(e) => setFromUser(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-medium bg-white"
              >
                {members.map((m) => (
                  <option key={m._id} value={m._id}>{m.name}</option>
                ))}
              </select>
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 hidden sm:block mt-5 shrink-0" />
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Paid To</label>
              <select
                value={toUser}
                onChange={(e) => setToUser(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-medium bg-white"
              >
                {members.map((m) => (
                  <option key={m._id} value={m._id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Date</label>
              <input
                type="date"
                value={settlementDate}
                onChange={(e) => setSettlementDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <input
            type="text"
            placeholder="Note (e.g. GPay / Cash)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-600/25 transition disabled:opacity-60"
          >
            {saving ? 'Recording...' : 'Confirm Payment'}
          </button>
        </form>
      </div>
    </div>
  );
}
