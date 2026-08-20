import { motion } from 'framer-motion';

const LoadingScreen = () => (
  <div className="flex h-full min-h-screen items-center justify-center bg-surface-950">
    <motion.div
      className="relative h-12 w-12"
      animate={{ rotate: 360 }}
      transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
    >
      <div className="absolute inset-0 rounded-full border-2 border-brand-500/20" />
      <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-brand-400" />
    </motion.div>
  </div>
);

export default LoadingScreen;
