import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { Gift, Download, Users, Copy, Check, Ticket, Calendar } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';

const BONUS_STORE = [
  { id: 1, title: 'Launch Special Bonus 1', item: 'Bonus Credits Pack' },
  { id: 2, title: 'Launch Special Bonus 2', item: 'Priority Access Pass' },
  { id: 3, title: 'Launch Special Bonus 3', item: '12-Style Preset Bundle' },
  { id: 4, title: 'Launch Special Bonus 4', item: 'Motion Reference Kit' },
  { id: 5, title: 'Launch Special Bonus 5', item: '30-Min Strategy Call' },
  { id: 6, title: 'Launch Special Bonus 6', item: 'Beta Access Pass' },
];

const BonusCard = ({ bonus, index }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.05 }}
    className="flex flex-col rounded-2xl border border-white/5 bg-surface-900/60 p-5"
  >
    <span className="mb-4 inline-flex w-fit items-center rounded-full bg-brand-500/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-brand-400">
      Special bonus
    </span>

    <div className="mb-4 flex flex-col items-center gap-2 rounded-xl bg-gradient-to-br from-brand-600/15 to-accent-500/10 py-6">
      <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-lg shadow-brand-600/20">
        <Gift size={22} />
      </div>
      <span className="text-xs font-semibold text-slate-300">FusionStudio</span>
    </div>

    <h3 className="text-center font-display text-base font-semibold text-white">{bonus.title}</h3>

    <div className="mt-3 flex justify-center">
      <span className="rounded-full border border-white/10 bg-surface-800/60 px-3 py-1 text-xs font-medium text-slate-300">
        {bonus.item}
      </span>
    </div>

    <button
      onClick={() => toast.info('This bonus unlocks soon.')}
      className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/20 transition-shadow hover:shadow-brand-600/40"
    >
      <Download size={16} /> Download
    </button>
  </motion.div>
);

const Bonuses = () => {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [coupon, setCoupon] = useState('');

  const referralCode = `FUSION-${(user?._id || '').slice(-6).toUpperCase() || 'XXXXXX'}`;
  const referralLink = `${window.location.origin}/signup?ref=${referralCode}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy — copy it manually.');
    }
  };

  const redeem = () => {
    if (!coupon.trim()) return toast.error('Enter a coupon code.');
    toast.info('Coupon redemption opens soon.');
    setCoupon('');
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">Bonuses</h1>
        <p className="mt-1 text-sm text-slate-400">Earn extra credits and unlock rewards.</p>
      </div>

      <div>
        <h2 className="mb-4 text-sm font-semibold text-white">Bonus store</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BONUS_STORE.map((bonus, i) => (
            <BonusCard key={bonus.id} bonus={bonus} index={i} />
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-brand-500/20 bg-gradient-to-br from-brand-600/10 to-surface-900/60 p-6">
        <div className="flex items-start gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-500/20 text-brand-400"><Users size={22} /></div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-semibold text-white">Invite friends, earn credits</h2>
            <p className="mt-1 text-sm text-slate-400">
              Get <span className="font-medium text-brand-400">500 credits</span> for every friend who signs up and runs their first generation.
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <div className="flex-1 truncate rounded-xl border border-white/10 bg-surface-950/60 px-4 py-2.5 text-sm text-slate-300">{referralLink}</div>
              <Button onClick={copyLink} variant={copied ? 'secondary' : 'primary'}>
                {copied ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy link</>}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/5 bg-surface-900/60 p-6">
          <div className="mb-3 grid h-11 w-11 place-items-center rounded-xl bg-accent-500/15 text-accent-400"><Calendar size={20} /></div>
          <h3 className="font-medium text-white">Daily bonus</h3>
          <p className="mt-1 text-sm text-slate-400">Claim free credits once every 24 hours just for showing up.</p>
          <Button variant="secondary" className="mt-4" onClick={() => toast.info('Daily bonus opens soon.')}><Gift size={16} /> Claim today's bonus</Button>
        </div>

        <div className="rounded-2xl border border-white/5 bg-surface-900/60 p-6">
          <div className="mb-3 grid h-11 w-11 place-items-center rounded-xl bg-emerald-500/15 text-emerald-400"><Ticket size={20} /></div>
          <h3 className="font-medium text-white">Redeem a coupon</h3>
          <p className="mt-1 text-sm text-slate-400">Have a promo code? Enter it to add credits to your balance.</p>
          <div className="mt-4 flex gap-2">
            <input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="ENTER CODE"
              className="flex-1 rounded-xl border border-white/5 bg-surface-800/60 px-3.5 py-2.5 text-sm uppercase tracking-wide text-slate-100 placeholder:text-slate-500 focus:border-brand-500/40 focus:outline-none focus:ring-1 focus:ring-brand-500/30" />
            <Button variant="secondary" onClick={redeem}>Redeem</Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Bonuses;
