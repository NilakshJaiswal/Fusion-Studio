import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Coins, TrendingDown, Gift, Zap, ArrowUpRight, ArrowDownRight, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '@/services/api';
import Button from '@/components/ui/Button';

const REASON_LABEL = {
  signup_bonus: 'Signup bonus', generation: 'Video generation', purchase: 'Credit purchase',
  referral: 'Referral reward', daily_bonus: 'Daily bonus', coupon: 'Coupon redeemed',
  refund: 'Refund', admin_adjustment: 'Adjustment',
};

const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

const StatCard = ({ icon: Icon, label, value, tint }) => (
  <div className="rounded-2xl border border-white/5 bg-surface-900/60 p-5">
    <div className={`mb-3 grid h-9 w-9 place-items-center rounded-lg ${tint}`}><Icon size={17} /></div>
    <p className="text-2xl font-display font-semibold text-white">{value.toLocaleString()}</p>
    <p className="mt-0.5 text-sm text-slate-400">{label}</p>
  </div>
);

const Credits = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [usage, setUsage] = useState([]);
  const [entries, setEntries] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);

  const loadHistory = async (page) => {
    const { data } = await api.get('/credits/history', { params: { page, limit: 15 } });
    setEntries(data.entries);
    setPagination(data.pagination);
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [s, u] = await Promise.all([api.get('/credits'), api.get('/credits/usage', { params: { days: 30 } })]);
        setSummary(s.data.summary);
        setUsage(u.data.usage);
        await loadHistory(1);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not load your usage history.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-surface-800/60" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-surface-800/40" />)}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-surface-800/40" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Usage History</h1>
          <p className="mt-1 text-sm text-slate-400">Track your balance, credit usage, and transaction history.</p>
        </div>
        <Button onClick={() => navigate('/upgrade')}><Sparkles size={16} /> Get more credits</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Coins} label="Current balance" value={summary.balance} tint="bg-brand-500/15 text-brand-400" />
        <StatCard icon={TrendingDown} label="Total spent" value={summary.totalSpent} tint="bg-red-500/15 text-red-400" />
        <StatCard icon={Zap} label="Videos generated" value={summary.generationsRun} tint="bg-accent-500/15 text-accent-400" />
        <StatCard icon={Gift} label="Credits earned" value={summary.totalEarned} tint="bg-emerald-500/15 text-emerald-400" />
      </div>

      <div className="rounded-2xl border border-white/5 bg-surface-900/60 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Usage · last 30 days</h2>
          <span className="text-xs text-slate-500">Credits spent per day</span>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={usage} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="usageFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" vertical={false} />
              <XAxis dataKey="date" tickFormatter={fmtDate} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#1a1228', border: '1px solid #ffffff1a', borderRadius: 12, fontSize: 12 }} labelStyle={{ color: '#e2e8f0' }} labelFormatter={(d) => fmtDate(d)} formatter={(v) => [`${v} credits`, 'Spent']} />
              <Area type="monotone" dataKey="spent" stroke="#a78bfa" strokeWidth={2} fill="url(#usageFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-white/5 bg-surface-900/60">
        <div className="border-b border-white/5 px-5 py-4"><h2 className="text-sm font-semibold text-white">Transaction history</h2></div>
        {entries.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-slate-500">No transactions yet.</div>
        ) : (
          <div className="divide-y divide-white/5">
            {entries.map((e, i) => {
              const isCredit = e.type === 'credit';
              return (
                <motion.div key={e._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.03, 0.2) }} className="flex items-center gap-3 px-5 py-3.5">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${isCredit ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                    {isCredit ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-slate-200">
                      {REASON_LABEL[e.reason] || e.reason}
                      {e.generation?.prompt ? <span className="text-slate-500"> · {e.generation.prompt}</span> : ''}
                    </p>
                    <p className="text-xs text-slate-500">{fmtDate(e.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-semibold ${isCredit ? 'text-emerald-400' : 'text-slate-200'}`}>{isCredit ? '+' : '−'}{e.amount}</p>
                    <p className="text-xs text-slate-500">bal {e.balanceAfter.toLocaleString()}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-center gap-2 border-t border-white/5 py-3">
            <Button variant="ghost" onClick={() => loadHistory(pagination.page - 1)} disabled={pagination.page <= 1}>Previous</Button>
            <span className="px-2 text-sm text-slate-400">{pagination.page} / {pagination.pages}</span>
            <Button variant="ghost" onClick={() => loadHistory(pagination.page + 1)} disabled={pagination.page >= pagination.pages}>Next</Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Credits;
