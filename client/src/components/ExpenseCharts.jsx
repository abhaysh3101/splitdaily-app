import { useState } from 'react';
import { BarChart3, PieChart } from 'lucide-react';
import { formatMoney, getCategoryMeta } from '../utils/categories';

const CATEGORY_COLORS = {
  trip: '#0284c7',
  travel: '#4f46e5',
  food: '#f59e0b',
  home: '#10b981',
  shopping: '#ec4899',
  office: '#475569',
  other: '#9333ea',
};

export function DailySpendingChart({ data = [] }) {
  const [activeIdx, setActiveIdx] = useState(data.length - 1);
  const maxVal = Math.max(1, ...data.map((d) => Math.max(d.totalSpent, d.yourShare)));
  const activeDay = data[activeIdx] || data[data.length - 1];

  return (
    <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-xs">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-emerald-600" />
            Last 7 Days Spending
          </h3>
          {activeDay && (
            <p className="text-xs text-slate-500 mt-0.5">
              <span className="font-bold text-slate-800">{activeDay.label}</span>: Total{' '}
              <span className="font-bold text-slate-900">{formatMoney(activeDay.totalSpent)}</span> • Your share{' '}
              <span className="font-bold text-emerald-600">{formatMoney(activeDay.yourShare)}</span>
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 text-[10px] font-bold">
          <span className="flex items-center gap-1 text-slate-500">
            <span className="w-2 h-2 rounded-full bg-slate-300" /> Total
          </span>
          <span className="flex items-center gap-1 text-emerald-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Yours
          </span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
        {data.map((d, idx) => {
          const totalH = Math.max(4, Math.round((d.totalSpent / maxVal) * 100));
          const shareH = Math.max(d.yourShare > 0 ? 4 : 0, Math.round((d.yourShare / maxVal) * 100));
          const isSelected = idx === activeIdx;

          return (
            <button
              key={d.date}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`flex flex-col items-center gap-1.5 h-full justify-end rounded-xl p-1 transition ${
                isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
              }`}
            >
              <div className="w-full flex items-end justify-center gap-1 h-24">
                <div
                  className="w-2.5 sm:w-3 rounded-t-md bg-slate-200 transition-all duration-300"
                  style={{ height: `${totalH}%` }}
                />
                <div
                  className={`w-2.5 sm:w-3 rounded-t-md transition-all duration-300 ${
                    isSelected ? 'bg-emerald-600' : 'bg-emerald-400'
                  }`}
                  style={{ height: `${shareH}%` }}
                />
              </div>
              <span
                className={`text-[10px] font-bold ${
                  isSelected ? 'text-emerald-700' : 'text-slate-400'
                }`}
              >
                {d.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CategoryDonutChart({ data = [] }) {
  const total = data.reduce((sum, item) => sum + item.amount, 0);
  if (total <= 0) return null;

  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-xs">
      <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5 mb-4">
        <PieChart className="w-4 h-4 text-emerald-600" />
        Spending by Category
      </h3>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="relative w-32 h-32 shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            {data.map((item) => {
              const pct = item.amount / total;
              const dash = pct * circumference;
              const strokeDasharray = `${dash} ${circumference - dash}`;
              const strokeDashoffset = -offset;
              offset += dash;
              return (
                <circle
                  key={item.category}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke={CATEGORY_COLORS[item.category] || '#10b981'}
                  strokeWidth="14"
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-bold uppercase text-slate-400">Total</span>
            <span className="text-xs font-black text-slate-900">{formatMoney(total)}</span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2">
          {data.map((item) => {
            const meta = getCategoryMeta(item.category);
            const pct = Math.round((item.amount / total) * 100);
            return (
              <div key={item.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[item.category] || '#10b981' }}
                    />
                    {meta.label}
                  </span>
                  <span className="font-extrabold text-slate-900">
                    {formatMoney(item.amount)}{' '}
                    <span className="text-slate-400 font-semibold">({pct}%)</span>
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: CATEGORY_COLORS[item.category] || '#10b981',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function MemberBalanceChart({ members = [], netBalances = {}, currency = '₹' }) {
  const active = members.filter((m) => m.role !== 'superadmin');
  if (active.length === 0) return null;
  const maxAbs = Math.max(1, ...active.map((m) => Math.abs(netBalances[m._id] || 0)));

  return (
    <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-xs">
      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
        <BarChart3 className="w-4 h-4 text-emerald-600" />
        Member Balance Graph
      </h3>
      <div className="space-y-2.5">
        {active.map((m) => {
          const bal = netBalances[m._id] || 0;
          const pct = Math.round((Math.abs(bal) / maxAbs) * 100);
          const positive = bal >= 0;
          return (
            <div key={m._id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">{m.name}</span>
                <span
                  className={`font-extrabold ${
                    Math.abs(bal) < 0.01
                      ? 'text-slate-400'
                      : positive
                      ? 'text-emerald-600'
                      : 'text-rose-600'
                  }`}
                >
                  {Math.abs(bal) < 0.01
                    ? 'Settled'
                    : positive
                    ? `+${formatMoney(bal, currency)}`
                    : `-${formatMoney(bal, currency)}`}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    positive ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.max(bal === 0 ? 0 : 6, pct)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
