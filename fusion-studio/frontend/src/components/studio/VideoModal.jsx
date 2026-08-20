import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Link2 } from 'lucide-react';
import { toast } from 'react-toastify';
import DownloadButton from '@/components/ui/DownloadButton';

const fmtBytes = (bytes) => {
  if (!bytes) return '—';
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;
};

const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString() : '—');

const VideoModal = ({ generation, onClose }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(generation.resultVideoUrl);
      toast.success('Link copied to clipboard');
    } catch {
      toast.error('Could not copy the link');
    }
  };

  return (
    <AnimatePresence>
      {generation && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-surface-900 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
              <p className="truncate text-sm font-medium text-slate-200">{generation.prompt || 'Untitled generation'}</p>
              <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white" aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className="bg-black">
              <video src={generation.resultVideoUrl} poster={generation.thumbnailUrl || undefined} controls autoPlay loop playsInline className="max-h-[60vh] w-full object-contain" />
            </div>

            <div className="grid grid-cols-2 gap-x-6 gap-y-2 border-b border-white/5 px-4 py-3 text-xs sm:grid-cols-4">
              <div><p className="text-slate-500">Duration</p><p className="text-slate-200">{generation.durationSeconds ? `${generation.durationSeconds.toFixed(1)}s` : '—'}</p></div>
              <div><p className="text-slate-500">Resolution</p><p className="text-slate-200">{generation.resolution || '—'}</p></div>
              <div><p className="text-slate-500">File size</p><p className="text-slate-200">{fmtBytes(generation.fileSizeBytes)}</p></div>
              <div><p className="text-slate-500">Credits used</p><p className="text-slate-200">{generation.creditsSpent ?? '—'}</p></div>
              <div><p className="text-slate-500">Created</p><p className="text-slate-200">{fmtDateTime(generation.createdAt)}</p></div>
              <div><p className="text-slate-500">Completed</p><p className="text-slate-200">{fmtDateTime(generation.completedAt)}</p></div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 px-4 py-3">
              <button onClick={copyLink} className="inline-flex items-center gap-2 rounded-xl bg-surface-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-surface-700/70">
                <Link2 size={16} /> Copy link
              </button>
              <DownloadButton url={generation.resultVideoUrl} filename={`fusion-studio-video-${generation._id}.mp4`} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default VideoModal;
