import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { Check, Sparkles, Zap, User, Briefcase, Gift, Coins, ShieldCheck, Tag } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import Button from '@/components/ui/Button';

const PLAN_ICON = { sparkles: Sparkles, zap: Zap, user: User, briefcase: Briefcase };

const SectionLabel = ({ icon: Icon, children }) => (
  <div className="mb-4 flex items-center gap-2">
    <Icon size={14} className="text-brand-400" />
    <span className="text-xs font-semibold uppercase tracking-wider text-brand-400">{children}</span>
  </div>
);

const Upgrade = () => {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [bundles, setBundles] = useState([]);
  const [packs, setPacks] = useState([]);
  const [checkoutEnabled, setCheckoutEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(null);

  const currentPlan = user?.subscription?.plan || 'FREE';

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/billing/plans');
        setPlans(data.plans);
        setBundles(data.bundles);
        setPacks(data.packs);
        setCheckoutEnabled(data.checkoutEnabled);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not load plans.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const buy = async (itemId) => {
    setCheckingOut(itemId);
    try {
      const { data } = await api.post('/billing/checkout', { itemId });
      if (data.url) window.location.href = data.url;
    } catch (err) {
      toast.info(err.response?.data?.message || 'Checkout is not available right now.');
    } finally {
      setCheckingOut(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-64 animate-pulse rounded-2xl bg-surface-800/40" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="text-center">
        <h1 className="font-display text-3xl font-semibold text-white">Upgrade your plan</h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-400">
          Choose the perfect plan for your needs and unlock more credits to create better videos.
        </p>
      </div>

      <div>
        <SectionLabel icon={Sparkles}>Main plans</SectionLabel>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan, i) => {
            const Icon = PLAN_ICON[plan.icon] || Sparkles;
            const isCurrent = plan.id === currentPlan;
            return (
              <motion.div key={plan.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="flex flex-col rounded-2xl border border-white/5 bg-surface-900/60 p-5">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-500/15 text-brand-400"><Icon size={20} /></div>
                <h3 className="mt-4 font-display text-base font-semibold text-white">{plan.name}</h3>
                <div className="mt-1 font-display text-2xl font-semibold text-white">${plan.price}</div>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-400">
                  <Check size={13} /> {plan.credits.toLocaleString()} credits / month
                </p>
                <ul className="mt-4 flex-1 space-y-1.5">
                  {plan.features.slice(1).map((f) => (
                    <li key={f} className="text-xs text-slate-400">{f}</li>
                  ))}
                </ul>
                {isCurrent ? (
                  <div className="mt-4 rounded-xl border border-white/10 py-2.5 text-center text-sm font-medium text-slate-400">Current plan</div>
                ) : (
                  <Button onClick={() => buy(plan.id)} loading={checkingOut === plan.id} className="mt-4 w-full">
                    Buy {plan.name}
                  </Button>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      <div>
        <SectionLabel icon={Gift}>Bundles</SectionLabel>
        <div className="grid gap-4 sm:grid-cols-2">
          {bundles.map((bundle, i) => (
            <motion.div key={bundle.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              className="relative flex items-center justify-between overflow-hidden rounded-2xl border border-white/5 bg-surface-900/60 p-6">
              <div className="min-w-0">
                <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-brand-500/15 text-brand-400"><Tag size={18} /></div>
                <h3 className="font-display text-lg font-semibold text-white">{bundle.name}</h3>
                <div className="mt-1 font-display text-2xl font-semibold text-white">${bundle.price}</div>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-400">
                  <Check size={13} /> {bundle.credits.toLocaleString()} total credits
                </p>
                <Button onClick={() => buy(bundle.id)} loading={checkingOut === bundle.id} className="mt-4">
                  Buy {bundle.name}
                </Button>
              </div>
              <div className="pointer-events-none absolute -right-4 -top-4 h-32 w-32 rounded-full bg-gradient-to-br from-brand-500/20 to-accent-500/10 blur-2xl" />
              <Gift size={72} className="shrink-0 text-brand-400/30" />
            </motion.div>
          ))}
        </div>
      </div>

      <div>
        <SectionLabel icon={Coins}>Credit packs</SectionLabel>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {packs.map((pack, i) => (
            <motion.div key={pack.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="flex flex-col rounded-2xl border border-white/5 bg-surface-900/60 p-5">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-amber-500/15 text-amber-400"><Coins size={20} /></div>
              <h3 className="mt-3 text-sm font-semibold text-white">{pack.name}</h3>
              <div className="mt-1 font-display text-xl font-semibold text-white">${pack.price}</div>
              <p className="mt-1 text-xs text-slate-500">{pack.credits.toLocaleString()} credits</p>
              <Button onClick={() => buy(pack.id)} loading={checkingOut === pack.id} variant="secondary" className="mt-4">
                Buy Now
              </Button>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
        <ShieldCheck size={14} /> Secure payments. Cancel anytime. No hidden fees.
      </div>

      {!checkoutEnabled && (
        <p className="text-center text-xs text-slate-600">Payments are being finalized. You can explore plans now — checkout opens soon.</p>
      )}
    </div>
  );
};

export default Upgrade;
