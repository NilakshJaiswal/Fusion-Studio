import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home } from 'lucide-react';
import Logo from '@/components/brand/Logo';
import Button from '@/components/ui/Button';

const NotFound = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-surface-950 px-6 text-center">
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="flex flex-col items-center">
      <Logo />
      <p className="mt-10 font-display text-6xl font-semibold text-white">404</p>
      <p className="mt-3 max-w-sm text-sm text-slate-400">That page drifted out of frame. Let's get you back to your studio.</p>
      <Link to="/dashboard" className="mt-8"><Button><Home size={16} /> Back to dashboard</Button></Link>
    </motion.div>
  </div>
);

export default NotFound;
