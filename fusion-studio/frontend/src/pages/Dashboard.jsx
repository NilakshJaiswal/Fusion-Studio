import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Coins, Film, CheckCircle2, Zap, Plus, ArrowRight, Play, Clock, XCircle, Loader2 } from 'lucide-react';
import api from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';

const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

const STATUS_BADGE = {
  completed: { icon: CheckCircle2, cls: 'text-emerald-400 bg-emerald-500/10' },
  failed: { icon: XCircle, cls: 'text-red-400 bg-red-500/10' },
  processing: { icon: Loader2, cls: 'text-brand-400 bg-brand-500/10', spin: true },
  queued: { icon: Clock, cls: 'text-amber-400 bg-amber-500/10' },
  uploading: { icon: Loader2, cls: 'text-slate-400 bg-slate-500/10', spin: true },
};

const StatCard = ({ icon: Icon, label, value, tint, sub }) => (
  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-white/5 bg-surface-900/60 p-5">
    <div className="flex items-start justify-between">
      <div className={`grid h-10 w-10 place-items-center rounded-xl ${tint}`}><Icon size={18} /></div>
    </div>
    <p className="mt-4 text-2xl font-display font-semibold text-white">{value}</p>
    <p className="mt-0.5 text-sm text-slate-400">{label}</p>
    {sub && <p className="mt-1 text-xs text-slate-600">{sub}</p>}
  </motion.div>
);

const Dashboard = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [usage, setUsage] = useState([]);
  const [recent, setRecent] = useState([]);
  const [totalGenerations, setTotalGenerations] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [creditRes, usageRes, genRes] = await Promise.all([
          api.get('/credits'),
          api.get('/credits/usage', { params: { days: 14 } }),
          api.get('/generations', { params: { page: 1, limit: 6 } }),
        ]);
        setSummary(creditRes.data.summary);
        setUsage(usageRes.data.usage);
        setRecent(genRes.data.generations);
        setTotalGenerations(genRes.data.pagination.total);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not load your dashboard.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const completedCount = useMemo(() => recent.filter((g) => g.status === 'completed').length, [recent]);
  const firstName = (user?.name || '').split(' ')[0];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-9 w-64 animate-pulse rounded-lg bg-surface-800/60" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-surface-800/40" />)}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-surface-800/40" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-br from-surface-900 to-surface-950 p-6">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold text-white">Welcome back{firstName ? `, ${firstName}` : ''}</h1>
            <p className="mt-1 text-sm text-slate-400">
              You have <span className="font-medium text-brand-400">{(user?.credits ?? 0).toLocaleString()}</span> credits to spend on your next generation.
            </p>
          </div>
          <Link to="/studio"><Button><Plus size={16} /> New generation</Button></Link>
        </div>
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-600/10 blur-3xl" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Coins} label="Credit balance" value={(summary?.balance ?? 0).toLocaleString()} tint="bg-brand-500/15 text-brand-400" sub="10 credits per second of video" />
        <StatCard icon={Film} label="Total videos" value={totalGenerations} tint="bg-accent-500/15 text-accent-400" />
        <StatCard icon={Zap} label="Credits used" value={(summary?.totalSpent ?? 0).toLocaleString()} tint="bg-amber-500/15 text-amber-400" />
        <StatCard icon={CheckCircle2} label="Credits earned" value={(summary?.totalEarned ?? 0).toLocaleString()} tint="bg-emerald-500/15 text-emerald-400" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/5 bg-surface-900/60 p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Activity · last 14 days</h2>
            <Link to="/credits" className="text-xs text-brand-400 hover:text-brand-300">View details</Link>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={usage} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" vertical={false} />
                <XAxis dataKey="date" tickFormatter={fmtDate} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={20} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1a1228', border: '1px solid #ffffff1a', borderRadius: 12, fontSize: 12 }} labelStyle={{ color: '#e2e8f0' }} labelFormatter={fmtDate} formatter={(v) => [`${v} credits`, 'Spent']} />
                <Area type="monotone" dataKey="spent" stroke="#22d3ee" strokeWidth={2} fill="url(#dashFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/5 bg-surface-900/60 p-5">
          <h2 className="mb-4 text-sm font-semibold text-white">This batch</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-surface-800/50 px-4 py-3">
              <span className="text-sm text-slate-400">Recent completed</span>
              <span className="font-display text-lg font-semibold text-emerald-400">{completedCount}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-surface-800/50 px-4 py-3">
              <span className="text-sm text-slate-400">Credits used</span>
              <span className="font-display text-lg font-semibold text-brand-400">{(summary?.totalSpent ?? 0).toLocaleString()}</span>
            </div>
            <Link to="/upgrade" className="flex items-center justify-between rounded-xl bg-gradient-to-r from-brand-600/20 to-accent-500/10 px-4 py-3 ring-1 ring-brand-500/20 transition-colors hover:from-brand-600/30">
              <span className="text-sm font-medium text-white">Need more credits?</span>
              <ArrowRight size={16} className="text-brand-400" />
            </Link>
          </div>
        </div>
      </div>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Recent projects</h2>
          <Link to="/all-videos" className="text-xs text-brand-400 hover:text-brand-300">View all</Link>
        </div>

        {recent.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 bg-surface-900/40 py-16 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-500/10"><Film size={22} className="text-brand-400" /></div>
            <p className="text-sm text-slate-400">No projects yet — your first video is one click away.</p>
            <Link to="/studio"><Button variant="secondary"><Plus size={16} /> Create a video</Button></Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((g, i) => {
              const badge = STATUS_BADGE[g.status] || STATUS_BADGE.queued;
              const BadgeIcon = badge.icon;
              const playable = g.status === 'completed' && g.resultVideoUrl;
              return (
                <motion.div key={g._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.05, 0.3) }}>
                  <Link to="/all-videos" className="group block overflow-hidden rounded-2xl border border-white/5 bg-surface-900/60">
                    <div className="relative aspect-video overflow-hidden bg-black">
                      {playable ? (
                        <video src={g.resultVideoUrl} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                      ) : g.sourceImageUrl && g.sourceImageUrl !== 'pending' ? (
                        <img src={g.sourceImageUrl} alt="" className="h-full w-full object-cover opacity-60" />
                      ) : (
                        <div className="grid h-full place-items-center"><Film size={24} className="text-slate-700" /></div>
                      )}
                      {playable && (
                        <span className="absolute inset-0 grid place-items-center bg-black/20 opacity-0 transition-opacity group-hover:opacity-100">
                          <span className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-surface-950"><Play size={18} className="ml-0.5" /></span>
                        </span>
                      )}
                      <span className={`absolute left-2 top-2 grid h-6 w-6 place-items-center rounded-full ${badge.cls}`}>
                        <BadgeIcon size={12} className={badge.spin ? 'animate-spin' : ''} />
                      </span>
                    </div>
                    <div className="p-3.5">
                      <p className="truncate text-sm text-slate-200">{g.prompt || 'Untitled generation'}</p>
                      <p className="mt-1 text-xs text-slate-500">{fmtDate(g.createdAt)}</p>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
