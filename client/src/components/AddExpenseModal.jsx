import { useState, useEffect, useMemo } from 'react';
import { X, Calendar, IndianRupee, Check } from 'lucide-react';
import { api } from '../utils/api';
import { playSuccessSound } from '../utils/sound';
import { useAuth } from '../context/AuthContext';

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export default function AddExpenseModal({ group: initialGroup, onClose, onAdded }) {
  const { user, showToast } = useAuth();
  const [groups, setGroups] = useState(initialGroup ? [initialGroup] : []);
  const [selectedGroupId, setSelectedGroupId] = useState(initialGroup?._id || '');
  const [activeGroup, setActiveGroup] = useState(initialGroup || null);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10));
  const [paidBy, setPaidBy] = useState(user._id);
  const [splitType, setSplitType] = useState('equal');
  const [includedIds, setIncludedIds] = useState([]);
  const [customValues, setCustomValues] = useState({});
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!initialGroup) {
      api('/groups').then((d) => {
        const list = d.groups || [];
        setGroups(list);
        if (list.length > 0 && !selectedGroupId) {
          setSelectedGroupId(list[0]._id);
        }
      });
    }
  }, [initialGroup, selectedGroupId]);

  useEffect(() => {
    if (initialGroup) {
      setActiveGroup(initialGroup);
      setIncludedIds(
        initialGroup.members.filter((m) => m.role !== 'superadmin').map((m) => m._id)
      );
    } else if (selectedGroupId) {
      const found = groups.find((g) => g._id === selectedGroupId);
      if (found) {
        setActiveGroup(found);
        setIncludedIds(
          found.members.filter((m) => m.role !== 'superadmin').map((m) => m._id)
        );
      }
    }
  }, [initialGroup, selectedGroupId, groups]);

  const members = useMemo(
    () => (activeGroup?.members || []).filter((m) => m.role !== 'superadmin'),
    [activeGroup]
  );

  useEffect(() => {
    if (members.length > 0 && !members.some((m) => m._id === paidBy)) {
      setPaidBy(members[0]._id);
    }
  }, [members, paidBy]);
  const totalNum = round2(Number(amount) || 0);

  const toggleInclude = (id) => {
    setIncludedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const computedSplits = useMemo(() => {
    if (!members.length) return [];
    if (splitType === 'equal') {
      const picked = members.filter((m) => includedIds.includes(m._id));
      if (picked.length === 0) return [];
      const base = round2(totalNum / picked.length);
      let running = 0;
      return picked.map((m, idx) => {
        const val = idx === picked.length - 1 ? round2(totalNum - running) : base;
        running = round2(running + val);
        return { user: m._id, name: m.name, amount: Math.max(0, val), percentage: 0 };
      });
    }
    if (splitType === 'exact') {
      return members
        .map((m) => ({
          user: m._id,
          name: m.name,
          amount: round2(Number(customValues[m._id] || 0)),
          percentage: 0,
        }))
        .filter((s) => s.amount > 0);
    }
    // percentage
    return members
      .map((m) => {
        const pct = round2(Number(customValues[m._id] || 0));
        return {
          user: m._id,
          name: m.name,
          amount: round2((totalNum * pct) / 100),
          percentage: pct,
        };
      })
      .filter((s) => s.percentage > 0);
  }, [members, includedIds, splitType, totalNum, customValues]);

  const splitSum = round2(computedSplits.reduce((a, b) => a + b.amount, 0));
  const pctSum = round2(computedSplits.reduce((a, b) => a + b.percentage, 0));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeGroup) return setError('Select a group first');
    if (!title.trim()) return setError('Enter what you paid for');
    if (totalNum <= 0) return setError('Enter a valid amount');
    if (computedSplits.length === 0) return setError('Select at least one person to split with');

    if (splitType === 'exact' && Math.abs(splitSum - totalNum) > 0.1) {
      return setError(`Exact amounts (₹${splitSum}) must equal ₹${totalNum}`);
    }
    if (splitType === 'percentage' && Math.abs(pctSum - 100) > 0.2) {
      return setError(`Percentages (${pctSum}%) must equal 100%`);
    }

    setSaving(true);
    setError('');
    try {
      await api(`/expenses/group/${activeGroup._id}`, {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          amount: totalNum,
          expenseDate,
          paidBy,
          splitType,
          splits: computedSplits.map((s) => ({
            user: s.user,
            amount: s.amount,
            percentage: s.percentage,
          })),
          notes: notes.trim(),
        }),
      });
      playSuccessSound();
      showToast(`Added "${title.trim()}" (₹${totalNum}) & notified members!`);
      onAdded();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col animate-slide-up">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">Add Daily Expense</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm font-medium">{error}</div>
          )}

          {!initialGroup && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Group
              </label>
              <select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {groups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.name} ({g.members?.length || 0} members)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Expense Title
              </label>
              <input
                type="text"
                placeholder="Dinner, Cab, Hotel..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Amount (₹)
              </label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Paid By
              </label>
              <select
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {members.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m._id === user._id ? `${m.name} (You)` : m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Split Type Tabs */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Split Method
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-2xl">
              {[
                { id: 'equal', label: 'Equal (=)' },
                { id: 'exact', label: 'Exact (₹)' },
                { id: 'percentage', label: 'Percent (%)' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSplitType(tab.id)}
                  className={`py-2 rounded-xl text-xs font-bold transition ${
                    splitType === tab.id
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Member Split List */}
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {members.map((m) => {
              const isIncluded = includedIds.includes(m._id);
              const splitPreview = computedSplits.find((s) => s.user === m._id);

              return (
                <div
                  key={m._id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-2xl border border-slate-100 bg-slate-50/70"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {splitType === 'equal' && (
                      <button
                        type="button"
                        onClick={() => toggleInclude(m._id)}
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition ${
                          isIncluded
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white border border-slate-300 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                      style={{ backgroundColor: m.avatarColor || '#10b981' }}
                    >
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-semibold text-slate-800 truncate">
                      {m._id === user._id ? `${m.name} (You)` : m.name}
                    </span>
                  </div>

                  {splitType === 'equal' ? (
                    <span className="text-sm font-bold text-slate-700">
                      ₹{splitPreview?.amount || 0}
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0"
                        value={customValues[m._id] || ''}
                        onChange={(e) =>
                          setCustomValues((prev) => ({ ...prev, [m._id]: e.target.value }))
                        }
                        className="w-24 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-right text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <span className="text-xs font-bold text-slate-500 w-4">
                        {splitType === 'percentage' ? '%' : '₹'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {splitType !== 'equal' && (
            <div className="flex justify-between text-xs font-semibold px-1 text-slate-500">
              <span>
                {splitType === 'exact'
                  ? `Entered: ₹${splitSum} / ₹${totalNum}`
                  : `Entered: ${pctSum}% / 100%`}
              </span>
              <span
                className={
                  (splitType === 'exact' && Math.abs(splitSum - totalNum) <= 0.1) ||
                  (splitType === 'percentage' && Math.abs(pctSum - 100) <= 0.2)
                    ? 'text-emerald-600'
                    : 'text-amber-600'
                }
              >
                {splitType === 'exact'
                  ? `Left: ₹${round2(totalNum - splitSum)}`
                  : `Left: ${round2(100 - pctSum)}%`}
              </span>
            </div>
          )}

          <input
            type="text"
            placeholder="Optional note (e.g. Paid via UPI)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          <button
            type="submit"
            disabled={saving || groups.length === 0}
            className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold shadow-lg shadow-emerald-600/25 transition disabled:opacity-60"
          >
            {saving ? 'Saving & Notifying...' : 'Save Expense'}
          </button>
        </form>
      </div>
    </div>
  );
}
