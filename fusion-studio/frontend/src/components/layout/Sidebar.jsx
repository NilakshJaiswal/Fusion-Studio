import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Clapperboard, Replace, GraduationCap, Gift, LifeBuoy, Coins, Film,
  LayoutDashboard, X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Logo from '@/components/brand/Logo';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/all-videos', label: 'All Videos', icon: Film },
  { to: '/studio', label: 'Motion Control', icon: Clapperboard },
  { to: '/animate-replace', label: 'Animate Replace', icon: Replace },
  { to: '/credits', label: 'Usage History', icon: Coins },
  { to: '/training', label: 'Training', icon: GraduationCap },
  { to: '/bonuses', label: 'Bonuses', icon: Gift },
  { to: 'https://help.ravikukreja.com/', label: 'Support', icon: LifeBuoy, external: true },
];

const Sidebar = ({ open, onClose }) => {
  const { user } = useAuth();
  const plan = user?.subscription?.plan || 'FREE';

  const linkClasses = (isActive) =>
    `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
      isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
    }`;

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden" onClick={onClose} aria-hidden="true" />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/5 bg-surface-900/80 backdrop-blur-xl transition-transform duration-300 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between px-5 py-6">
          <Logo />
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 lg:hidden" aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {NAV.map(({ to, label, icon: Icon, external }) =>
            external ? (
              <a key={to} href={to} target="_blank" rel="noopener noreferrer" className={linkClasses(false)}>
                <Icon size={18} className="relative z-10" />
                <span className="relative z-10">{label}</span>
              </a>
            ) : (
              <NavLink key={to} to={to} onClick={onClose} className={({ isActive }) => linkClasses(isActive)}>
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="active-rail"
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-600/20 to-accent-500/10 ring-1 ring-brand-500/30"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      />
                    )}
                    <Icon size={18} className={`relative z-10 ${isActive ? 'text-brand-400' : ''}`} />
                    <span className="relative z-10">{label}</span>
                  </>
                )}
              </NavLink>
            )
          )}
        </nav>

        <div className="border-t border-white/5 p-3">
          <div className="rounded-xl bg-surface-800/60 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">Current plan</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
                plan === 'FREE' ? 'bg-slate-700/60 text-slate-300' : 'bg-gradient-to-r from-brand-500 to-accent-500 text-white'
              }`}>
                {plan}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-lg font-display font-semibold text-white">{(user?.credits ?? 0).toLocaleString()}</span>
              <span className="text-xs text-slate-500">credits</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
