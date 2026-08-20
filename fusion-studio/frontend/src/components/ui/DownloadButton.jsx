import { useState, useRef } from 'react';
import { Download, Check } from 'lucide-react';
import { toast } from 'react-toastify';

const DownloadButton = ({ url, filename, variant = 'primary', className = '' }) => {
  const [state, setState] = useState('idle');
  const inFlight = useRef(false);

  const handleDownload = async () => {
    if (!url || inFlight.current) return;
    inFlight.current = true;
    setState('downloading');

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Server responded ${res.status}`);

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename || `fusion-studio-video-${Date.now()}.mp4`;
      document.body.appendChild(a);
      a.click();
      a.remove();

      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      setState('done');
      setTimeout(() => setState('idle'), 2000);
    } catch (err) {
      toast.error('Could not download the video — the link may have expired. Try refreshing the page.');
      setState('idle');
    } finally {
      inFlight.current = false;
    }
  };

  const variants = {
    primary: 'bg-gradient-to-r from-brand-600 to-accent-500 text-white shadow-lg shadow-brand-600/20 hover:shadow-brand-600/40',
    secondary: 'bg-surface-700 text-slate-200 hover:bg-surface-700/70',
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={!url || state === 'downloading'}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all disabled:opacity-60 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {state === 'downloading' && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />}
      {state === 'done' && <Check size={16} />}
      {state === 'idle' && <Download size={16} />}
      {state === 'downloading' ? 'Downloading…' : state === 'done' ? 'Downloaded' : 'Download'}
    </button>
  );
};

export default DownloadButton;
