import { motion } from 'framer-motion';
import Logo from '@/components/brand/Logo';

const AuthShell = ({ title, subtitle, children, footer }) => (
  <div className="flex min-h-screen bg-surface-950">
    <div className="flex w-full flex-col justify-center px-6 py-12 lg:w-1/2 lg:px-16">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="mx-auto w-full max-w-sm">
        <div className="mb-8"><Logo /></div>
        <h1 className="font-display text-2xl font-semibold text-white">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-slate-400">{subtitle}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-6 text-sm text-slate-400">{footer}</div>}
      </motion.div>
    </div>

    <div className="relative hidden overflow-hidden lg:block lg:w-1/2">
      <div className="absolute inset-0 bg-gradient-to-br from-surface-900 via-surface-950 to-black" />
      <motion.div
        className="absolute -right-24 top-1/2 h-[36rem] w-[36rem] -translate-y-1/2"
        animate={{ rotate: 360 }}
        transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
      >
        <svg viewBox="0 0 100 100" className="h-full w-full opacity-30">
          <defs>
            <linearGradient id="auth-arc" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="42" fill="none" stroke="url(#auth-arc)" strokeWidth="0.5" strokeDasharray="120 80" strokeLinecap="round" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="url(#auth-arc)" strokeWidth="0.5" strokeDasharray="60 40" strokeLinecap="round" />
        </svg>
      </motion.div>
      <div className="absolute bottom-16 left-16 right-16">
        <p className="font-display text-3xl font-semibold leading-tight text-white">Turn a single frame into motion.</p>
        <p className="mt-3 max-w-md text-sm text-slate-400">Drive any still image with a reference video. Upload, generate, and download studio-grade motion in minutes.</p>
      </div>
    </div>
  </div>
);

export default AuthShell;
