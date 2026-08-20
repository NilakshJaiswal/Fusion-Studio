import { motion } from 'framer-motion';

const Logo = ({ compact = false }) => (
  <div className="flex items-center gap-2.5">
    <div className="relative h-8 w-8">
      <motion.svg
        viewBox="0 0 32 32"
        className="absolute inset-0"
        animate={{ rotate: 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
      >
        <defs>
          <linearGradient id="afs-arc" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <circle cx="16" cy="16" r="13" fill="none" stroke="url(#afs-arc)" strokeWidth="2" strokeLinecap="round" strokeDasharray="46 40" />
      </motion.svg>
      <span className="absolute inset-0 m-auto h-2 w-2 rounded-full bg-white" />
    </div>
    {!compact && (
      <span className="font-display text-[15px] font-semibold leading-tight text-white">
        Fusion<span className="text-brand-400">Studio</span>
      </span>
    )}
  </div>
);

export default Logo;
