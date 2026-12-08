import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  UserPlus,
  CheckCircle2,
  Trash2,
  Calendar,
  ArrowRight,
  X,
  Check,
} from 'lucide-react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatDayLabel, formatMoney, getCategoryMeta } from '../utils/categories';
import AddExpenseModal from '../components/AddExpenseModal';
import SettleUpModal from '../components/SettleUpModal';
import { MemberBalanceChart } from '../components/ExpenseCharts';

export default function GroupDetailPage({ refreshKey }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, showToast } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [settlePreset, setSettlePreset] = useState(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [pickedIds, setPickedIds] = useState([]);

  const load = useCallback(() => {
    api(`/groups/${id}`)
      .then(setData)
      .catch(() => navigate('/groups'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const openAddMember = async () => {
    setShowAddMember(true);
    try {
      const res = await api('/auth/users');
      const existing = new Set((data?.group?.members || []).map((m) => m._id));
      setAvailableUsers((res.users || []).filter((u) => !existing.has(u._id)));
      setPickedIds([]);
    } catch {
      setAvailableUsers([]);
    }
  };

  const handleAddMembers = async () => {
    if (pickedIds.length === 0) return;
    try {
      await api(`/groups/${id}/members`, {
        method: 'POST',
        body: JSON.stringify({ memberIds: pickedIds }),
      });
      showToast('Members added!');
      setShowAddMember(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteExpense = async (expId) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await api(`/expenses/${expId}`, { method: 'DELETE' });
      showToast('Expense deleted');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-32 rounded-3xl bg-slate-200" />
        <div className="h-48 rounded-3xl bg-slate-200" />
      </div>
    );
  }

  const { group, totalSpent, netBalances, simplifiedDebts, dailyGroups, settlements } = data;
  const cat = getCategoryMeta(group.category);
  const CatIcon = cat.icon;
  const myBalance = netBalances[user._id] || 0;

  const memberById = new Map(group.members.map((m) => [m._id, m]));

  return (
    <div className="space-y-5 pb-8">
      {/* Header Card */}
      <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => navigate('/groups')}
            className="flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Groups
          </button>

          <button
            onClick={openAddMember}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add People
          </button>
        </div>

        <div className="flex items-center gap-3.5 mb-4">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${cat.bg} ${cat.text}`}>
            <CatIcon className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">{group.name}</h1>
            <p className="text-xs text-slate-500">
              {group.members.map((m) => (m._id === user._id ? 'You' : m.name.split(' ')[0])).join(', ')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="p-3 rounded-2xl bg-slate-50">
            <span className="text-[11px] font-bold uppercase text-slate-400">Total Group Spend</span>
            <p className="text-lg font-black text-slate-900">{formatMoney(totalSpent, group.currency)}</p>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50">
            <span className="text-[11px] font-bold uppercase text-slate-400">Your Net Status</span>
            <p
              className={`text-lg font-black ${
                Math.abs(myBalance) < 0.01
                  ? 'text-slate-500'
                  : myBalance > 0
                  ? 'text-emerald-600'
                  : 'text-rose-600'
              }`}
            >
              {Math.abs(myBalance) < 0.01
                ? 'Settled'
                : myBalance > 0
                ? `+${formatMoney(myBalance, group.currency)}`
                : `-${formatMoney(myBalance, group.currency)}`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => setShowAddExpense(true)}
            className="flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md shadow-emerald-600/20"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
          <button
            onClick={() => setSettlePreset({})}
            className="flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold"
          >
            <CheckCircle2 className="w-4 h-4" />
            Settle Up
          </button>
        </div>
      </div>

      {/* Member Balance Graph */}
      <MemberBalanceChart
        members={group.members}
        netBalances={netBalances}
        currency={group.currency}
      />

      {/* Simplified Debts ("Who pays whom") */}
      {simplifiedDebts.length > 0 && (
        <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-xs">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
            Who Has to Pay Whom
          </h2>
          <div className="space-y-2">
            {simplifiedDebts.map((debt, idx) => {
              const fromM = memberById.get(debt.from);
              const toM = memberById.get(debt.to);
              if (!fromM || !toM) return null;
              const isMePaying = debt.from === user._id;
              return (
                <div
                  key={idx}
                  className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl border ${
                    isMePaying ? 'bg-rose-50/70 border-rose-200' : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 min-w-0">
                    <span className="truncate">{isMePaying ? 'You' : fromM.name}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{debt.to === user._id ? 'You' : toM.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-extrabold text-slate-900">
                      {formatMoney(debt.amount, group.currency)}
                    </span>
                    <button
                      onClick={() =>
                        setSettlePreset({
                          from: debt.from,
                          to: debt.to,
                          amount: debt.amount,
                        })
                      }
                      className="px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                    >
                      Settle
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Daily-wise Expenses Timeline */}
      <section className="space-y-4">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 px-1">
          Daily-wise Expenses
        </h2>

        {dailyGroups.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-slate-300">
            <Calendar className="w-9 h-9 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-600">No expenses added yet</p>
            <p className="text-xs text-slate-400 mt-1">Tap "Add Expense" to split your first bill.</p>
          </div>
        ) : (
          dailyGroups.map((day) => (
            <div key={day.date} className="space-y-2">
              <div className="flex items-center justify-between px-2">
                <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                  {formatDayLabel(day.date)}
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-200/70 text-slate-700">
                  Day Total: {formatMoney(day.totalAmount, group.currency)}
                </span>
              </div>

              <div className="space-y-2">
                {day.expenses.map((exp) => {
                  const paidByMe = exp.paidBy?._id === user._id;
                  const mySplit = exp.splits.find((s) => s.user?._id === user._id);
                  const myShare = mySplit?.amount || 0;
                  const lentAmount = paidByMe ? exp.amount - myShare : 0;

                  return (
                    <div
                      key={exp._id}
                      className="bg-white rounded-3xl p-4 border border-slate-100 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-slate-900 truncate">{exp.title}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            <span className="font-semibold text-slate-700">
                              {paidByMe ? 'You' : exp.paidBy?.name}
                            </span>{' '}
                            paid {formatMoney(exp.amount, group.currency)} • Split {exp.splitType}
                          </p>
                          {exp.notes && (
                            <p className="text-[11px] text-slate-400 mt-1 italic">{exp.notes}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            {paidByMe ? (
                              <>
                                <span className="block text-[10px] font-bold text-emerald-600">
                                  you lent
                                </span>
                                <span className="text-sm font-extrabold text-emerald-600">
                                  {formatMoney(lentAmount, group.currency)}
                                </span>
                              </>
                            ) : myShare > 0 ? (
                              <>
                                <span className="block text-[10px] font-bold text-rose-600">
                                  you owe
                                </span>
                                <span className="text-sm font-extrabold text-rose-600">
                                  {formatMoney(myShare, group.currency)}
                                </span>
                              </>
                            ) : (
                              <span className="text-xs font-semibold text-slate-400">
                                Not involved
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => handleDeleteExpense(exp._id)}
                            className="p-1.5 rounded-xl text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Delete expense"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Split breakdown chips */}
                      <div className="flex flex-wrap gap-1.5 mt-3 pt-2.5 border-t border-slate-100">
                        {exp.splits.map((s) => (
                          <span
                            key={s.user?._id}
                            className="text-[11px] px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 font-medium"
                          >
                            {s.user?._id === user._id ? 'You' : s.user?.name?.split(' ')[0]}:{' '}
                            <strong>{formatMoney(s.amount, group.currency)}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </section>

      {/* Settlements History */}
      {settlements.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 px-1">
            Recent Settlements
          </h2>
          {settlements.map((st) => (
            <div
              key={st._id}
              className="flex items-center justify-between p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100 text-xs"
            >
              <div>
                <span className="font-bold text-slate-800">{st.fromUser?.name}</span> paid{' '}
                <span className="font-bold text-slate-800">{st.toUser?.name}</span>
                {st.note && <span className="text-slate-500"> ({st.note})</span>}
                <span className="block text-[11px] text-slate-400">{formatDayLabel(st.settlementDate)}</span>
              </div>
              <span className="font-extrabold text-emerald-700 text-sm">
                {formatMoney(st.amount, group.currency)}
              </span>
            </div>
          ))}
        </section>
      )}

      {showAddExpense && (
        <AddExpenseModal
          group={group}
          onClose={() => setShowAddExpense(false)}
          onAdded={() => {
            setShowAddExpense(false);
            load();
          }}
        />
      )}

      {settlePreset && (
        <SettleUpModal
          group={group}
          defaultFrom={settlePreset.from}
          defaultTo={settlePreset.to}
          defaultAmount={settlePreset.amount}
          onClose={() => setSettlePreset(null)}
          onSettled={() => {
            setSettlePreset(null);
            load();
          }}
        />
      )}

      {/* Add Members Modal */}
      {showAddMember && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Add People to {group.name}</h3>
              <button onClick={() => setShowAddMember(false)} className="p-2 rounded-full hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {availableUsers.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">
                All registered users are already in this group.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto mb-4">
                {availableUsers.map((u) => {
                  const picked = pickedIds.includes(u._id);
                  return (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() =>
                        setPickedIds((prev) =>
                          prev.includes(u._id) ? prev.filter((x) => x !== u._id) : [...prev, u._id]
                        )
                      }
                      className={`w-full flex items-center justify-between p-3 rounded-2xl border ${
                        picked ? 'border-emerald-500 bg-emerald-50' : 'border-slate-100'
                      }`}
                    >
                      <div className="text-left">
                        <p className="text-sm font-bold text-slate-900">{u.name}</p>
                        <p className="text-xs text-slate-400">{u.email}</p>
                      </div>
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center ${
                          picked ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              onClick={handleAddMembers}
              disabled={pickedIds.length === 0}
              className="w-full py-3 rounded-2xl bg-emerald-600 text-white font-bold disabled:opacity-50"
            >
              Add Selected ({pickedIds.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
