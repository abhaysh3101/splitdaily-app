import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Plus,
  ChevronRight,
  Wallet,
} from 'lucide-react';
import { api } from '../utils/api';
import { formatMoney, getCategoryMeta } from '../utils/categories';
import CreateGroupModal from '../components/CreateGroupModal';
import { DailySpendingChart, CategoryDonutChart } from '../components/ExpenseCharts';

export default function DashboardPage({ refreshKey }) {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateGroup, setShowCreateGroup] = useState(false);

  const load = useCallback(() => {
    api('/groups/summary')
      .then(setSummary)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-44 rounded-3xl bg-slate-200" />
        <div className="h-24 rounded-3xl bg-slate-200" />
        <div className="h-32 rounded-3xl bg-slate-200" />
      </div>
    );
  }

  const net = summary?.netBalance || 0;

  return (
    <div className="space-y-5 pb-6">
      {/* Hero Net Balance Card */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white p-5 sm:p-6 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5" />
            Overall Balance
          </span>
          <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-slate-200 font-medium flex items-center gap-1">
            <CalendarDays className="w-3 h-3" />
            Today: {formatMoney(summary?.todayYourShare || 0)} share
          </span>
        </div>

        <div className="text-3xl sm:text-4xl font-black tracking-tight mb-5">
          {net === 0 ? (
            <span className="text-emerald-300">All Settled Up</span>
          ) : net > 0 ? (
            <span className="text-emerald-400">+{formatMoney(net)}</span>
          ) : (
            <span className="text-rose-400">-{formatMoney(net)}</span>
          )}
          <p className="text-xs font-medium text-slate-300 mt-1">
            {net > 0
              ? 'Overall, people owe you'
              : net < 0
              ? 'Overall, you have to pay'
              : 'No pending dues across your groups'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/10 backdrop-blur-xs p-3.5">
            <div className="flex items-center gap-1.5 text-rose-300 text-xs font-bold mb-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              You Have to Pay
            </div>
            <div className="text-xl font-extrabold text-white">
              {formatMoney(summary?.totalYouOwe || 0)}
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 backdrop-blur-xs p-3.5">
            <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-bold mb-1">
              <ArrowDownLeft className="w-3.5 h-3.5" />
              Owed to You
            </div>
            <div className="text-xl font-extrabold text-white">
              {formatMoney(summary?.totalOwedToYou || 0)}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Expense Charts */}
      {summary?.dailyChart?.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <DailySpendingChart data={summary.dailyChart} />
          <CategoryDonutChart data={summary.categoryBreakdown || []} />
        </div>
      )}

      {/* Per-Person Breakdown (What you have to pay / receive) */}
      {summary?.peerBalances?.length > 0 && (
        <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-xs">
          <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider mb-3">
            Person-wise Summary
          </h2>
          <div className="space-y-2.5">
            {summary.peerBalances.map((p) => {
              const youOwe = p.amount < 0;
              return (
                <div
                  key={p.user._id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold"
                      style={{ backgroundColor: p.user.avatarColor || '#10b981' }}
                    >
                      {p.user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{p.user.name}</p>
                      <p className="text-xs text-slate-500">
                        {youOwe ? 'You have to pay' : 'Owes you'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-extrabold ${
                      youOwe ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {youOwe ? `-${formatMoney(p.amount)}` : `+${formatMoney(p.amount)}`}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Groups Section */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">
            Your Groups ({summary?.groups?.length || 0})
          </h2>
          <button
            onClick={() => setShowCreateGroup(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
          >
            <Plus className="w-3.5 h-3.5" />
            New Group
          </button>
        </div>

        {!summary?.groups?.length ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-slate-300">
            <p className="text-slate-600 font-semibold mb-2">No groups yet</p>
            <p className="text-xs text-slate-400 mb-4">
              Create a group for your Trip, Travelling, Food, or Home expenses.
            </p>
            <button
              onClick={() => setShowCreateGroup(true)}
              className="px-5 py-2.5 rounded-2xl bg-emerald-600 text-white text-sm font-bold"
            >
              Create First Group
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {summary.groups.map((g) => {
              const cat = getCategoryMeta(g.category);
              const Icon = cat.icon;
              return (
                <button
                  key={g._id}
                  onClick={() => navigate(`/groups/${g._id}`)}
                  className="flex items-center justify-between p-4 rounded-3xl bg-white border border-slate-100 shadow-xs hover:shadow-md hover:border-emerald-200 transition text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${cat.bg} ${cat.text}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{g.name}</p>
                      <p className="text-xs text-slate-400">
                        {g.memberCount} members • Today: {formatMoney(g.todaySpent, g.currency)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <div className="text-right">
                      {Math.abs(g.myBalance) < 0.01 ? (
                        <span className="text-xs font-bold text-slate-400">Settled</span>
                      ) : g.myBalance > 0 ? (
                        <>
                          <span className="block text-[10px] font-semibold text-emerald-600">
                            you get
                          </span>
                          <span className="text-sm font-extrabold text-emerald-600">
                            {formatMoney(g.myBalance, g.currency)}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="block text-[10px] font-semibold text-rose-600">
                            you pay
                          </span>
                          <span className="text-sm font-extrabold text-rose-600">
                            {formatMoney(g.myBalance, g.currency)}
                          </span>
                        </>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {showCreateGroup && (
        <CreateGroupModal
          onClose={() => setShowCreateGroup(false)}
          onCreated={(grp) => {
            setShowCreateGroup(false);
            navigate(`/groups/${grp._id}`);
          }}
        />
      )}
    </div>
  );
}
