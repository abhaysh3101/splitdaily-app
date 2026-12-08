import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Users, ChevronRight } from 'lucide-react';
import { api } from '../utils/api';
import { GROUP_CATEGORIES, getCategoryMeta, formatMoney } from '../utils/categories';
import CreateGroupModal from '../components/CreateGroupModal';

export default function GroupsPage({ refreshKey }) {
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(() => {
    api('/groups')
      .then((d) => setGroups(d.groups || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const filtered = filter === 'all' ? groups : groups.filter((g) => g.category === filter);

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-slate-900">Your Groups</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20"
        >
          <Plus className="w-4 h-4" />
          Create Group
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          onClick={() => setFilter('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition ${
            filter === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          All ({groups.length})
        </button>
        {GROUP_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setFilter(cat.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition ${
              filter === cat.id
                ? 'bg-emerald-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-20 rounded-3xl bg-slate-200" />
          <div className="h-20 rounded-3xl bg-slate-200" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-slate-300">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-600">No groups in this category</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((g) => {
            const cat = getCategoryMeta(g.category);
            const Icon = cat.icon;
            return (
              <button
                key={g._id}
                onClick={() => navigate(`/groups/${g._id}`)}
                className="w-full flex items-center justify-between p-4 rounded-3xl bg-white border border-slate-100 shadow-xs hover:shadow-md transition text-left"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${cat.bg} ${cat.text}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-slate-900 truncate">{g.name}</p>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                        {cat.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {g.members?.length || 0} people • Total spent: {formatMoney(g.totalSpent, g.currency)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-2">
                  <div className="text-right">
                    {Math.abs(g.myBalance) < 0.01 ? (
                      <span className="text-xs font-bold text-slate-400">Settled</span>
                    ) : g.myBalance > 0 ? (
                      <span className="text-sm font-extrabold text-emerald-600">
                        +{formatMoney(g.myBalance, g.currency)}
                      </span>
                    ) : (
                      <span className="text-sm font-extrabold text-rose-600">
                        -{formatMoney(g.myBalance, g.currency)}
                      </span>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {showCreate && (
        <CreateGroupModal
          onClose={() => setShowCreate(false)}
          onCreated={(grp) => {
            setShowCreate(false);
            navigate(`/groups/${grp._id}`);
          }}
        />
      )}
    </div>
  );
}
