import { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import { Sparkles, AlertCircle, Coins, Square } from 'lucide-react';
import api from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useGenerationPolling } from '@/hooks/useGenerationPolling';
import UploadDropzone from '@/components/studio/UploadDropzone';
import DownloadButton from '@/components/ui/DownloadButton';
import Button from '@/components/ui/Button';
import { readVideoDuration } from '@/utils/videoDuration';

const CREDITS_PER_SECOND = 10;

const STATUS_COPY = {
  uploading: 'Uploading your files…',
  queued: 'Queued for generation…',
  processing: 'Generating your video…',
  completed: 'Your video is ready.',
  failed: 'Generation failed.',
  cancelled: 'Generation cancelled.',
};

const GenerationWorkspace = ({ generationType, title, subtitle, showResolution = false }) => {
  const { user, patchUser } = useAuth();
  const navigate = useNavigate();

  const [resolution, setResolution] = useState('480p');
  const [image, setImage] = useState(null);
  const [video, setVideo] = useState(null);
  const [videoDuration, setVideoDuration] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resuming, setResuming] = useState(true);

  const { generation, polling, cancelling, start, reset, cancel } = useGenerationPolling();
  const notifiedRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/generations/active');
        if (data.generation && data.generation.generationType === generationType) {
          start(data.generation._id, data.generation);
        }
      } catch (_) {
        // nothing active, or not reachable
      } finally {
        setResuming(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!generation || notifiedRef.current === generation._id) return;
    if (generation.status === 'completed') {
      notifiedRef.current = generation._id;
      (async () => {
        try {
          const { data } = await api.get('/auth/me');
          patchUser(data.user);
        } catch (_) { /* non-fatal */ }
        toast.success(`Video generated successfully. ${generation.creditsSpent ?? ''} credits have been deducted.`);
      })();
    } else if (generation.status === 'failed') {
      notifiedRef.current = generation._id;
      toast.error('Generation failed. No credits were charged.');
    } else if (generation.status === 'cancelled') {
      notifiedRef.current = generation._id;
      toast.success('Generation cancelled. No credits were charged.');
    }
  }, [generation, patchUser]);

  const estimatedCost = videoDuration ? Math.ceil(videoDuration) * CREDITS_PER_SECOND : null;

  const credits = user?.credits ?? 0;
  const canAfford = estimatedCost !== null && credits >= estimatedCost;
  const ready = image && video && canAfford && !submitting && !polling;

  const busy = submitting || polling;
  const isDone = generation?.status === 'completed';
  const isFailed = generation?.status === 'failed';
  const isCancelled = generation?.status === 'cancelled';
  const isActive = busy && !isDone && !isFailed && !isCancelled;

  const statusText = useMemo(() => {
    if (submitting) return 'Starting…';
    return STATUS_COPY[generation?.status] || 'Working…';
  }, [submitting, generation?.status]);

  const handleVideoSelect = async (file) => {
    setVideo(file);
    try {
      const duration = await readVideoDuration(file);
      if (duration < 3 || duration > 30) {
        toast.error(`Video must be 3–30 seconds (yours is ${duration.toFixed(1)}s).`);
        setVideo(null);
        setVideoDuration(null);
        return;
      }
      setVideoDuration(duration);
    } catch {
      toast.error('Could not read that video — try a different file.');
      setVideo(null);
      setVideoDuration(null);
    }
  };

  const clearVideo = () => {
    setVideo(null);
    setVideoDuration(null);
  };

  const handleGenerate = async () => {
    if (!image || !video) return toast.error('Add both an image and a video first.');
    if (!canAfford) {
      toast.error("You don't have enough credits.");
      return navigate('/upgrade');
    }

    setSubmitting(true);
    reset();

    try {
      const form = new FormData();
      form.append('image', image);
      form.append('video', video);
      form.append('prompt', prompt);
      form.append('generationType', generationType);
      if (showResolution) form.append('resolution', resolution);

      const { data } = await api.post('/generations', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      start(data.generation._id, data.generation);
    } catch (err) {
      const status = err.response?.status;
      if (status === 402) {
        toast.error("You don't have enough credits.");
        navigate('/upgrade');
      } else {
        toast.error(err.response?.data?.message || 'Could not start generation.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleStop = async () => {
    const result = await cancel();
    if (!result.ok && !result.alreadyCancelling) toast.error(result.message);
  };

  const startOver = () => {
    reset();
    setImage(null);
    clearVideo();
    setPrompt('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">{title}</h1>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-surface-800/60 px-3 py-2">
          <Coins size={16} className="text-brand-400" />
          <span className="text-sm text-slate-300"><span className="font-semibold text-white">{credits.toLocaleString()}</span> credits</span>
          <span className="mx-1 text-slate-600">·</span>
          <span className="text-xs text-slate-500">{CREDITS_PER_SECOND} credits / second, charged on completion</span>
        </div>
      </div>

      {resuming ? (
        <div className="h-64 animate-pulse rounded-2xl border border-white/5 bg-surface-800/40" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-5 lg:col-span-2">
            <div className="rounded-2xl border border-white/5 bg-surface-900/60 p-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                <UploadDropzone kind="image" file={image} onSelect={setImage} onClear={() => setImage(null)} />
                <UploadDropzone kind="video" file={video} onSelect={handleVideoSelect} onClear={clearVideo} />
              </div>

              {showResolution && (
                <div className="mt-4">
                  <label className="mb-1.5 block text-sm font-medium text-slate-300">Output resolution</label>
                  <div className="flex gap-2">
                    {['480p', '720p'].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setResolution(r)}
                        className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                          resolution === r ? 'border-brand-500/40 bg-brand-500/10 text-white' : 'border-white/5 bg-surface-800/60 text-slate-400 hover:border-white/10'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4">
                <label className="mb-1.5 block text-sm font-medium text-slate-300">Prompt <span className="text-slate-500">(optional)</span></label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  maxLength={2000}
                  rows={3}
                  placeholder="Describe any adjustments to guide the result…"
                  className="w-full resize-none rounded-xl border border-white/5 bg-surface-800/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-brand-500/40 focus:outline-none focus:ring-1 focus:ring-brand-500/30"
                />
                <div className="mt-1 text-right text-xs text-slate-600">{prompt.length}/2000</div>
              </div>

              {videoDuration && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-surface-800/50 px-3 py-2 text-sm">
                  <span className="text-slate-400">Estimated cost (charged only if successful)</span>
                  <span className="font-semibold text-white">
                    {estimatedCost} credits <span className="font-normal text-slate-500">({Math.ceil(videoDuration)}s × {CREDITS_PER_SECOND})</span>
                  </span>
                </div>
              )}

              {estimatedCost !== null && !canAfford && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-300">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>You need {estimatedCost} credits to generate. <button onClick={() => navigate('/upgrade')} className="font-semibold underline">Upgrade</button> to continue.</span>
                </div>
              )}

              {isActive ? (
                <Button
                  onClick={handleStop}
                  loading={cancelling}
                  className="mt-4 w-full !bg-red-600 !bg-none hover:!bg-red-700 !shadow-red-600/20"
                >
                  {!cancelling && <Square size={16} />}
                  {cancelling ? 'Stopping…' : 'Stop Generation'}
                </Button>
              ) : (
                <Button onClick={handleGenerate} loading={submitting} disabled={!ready} className="mt-4 w-full">
                  {!submitting && <Sparkles size={16} />}
                  {submitting ? statusText : estimatedCost ? `Generate · ${estimatedCost} credits` : 'Add a video to see cost'}
                </Button>
              )}
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="flex min-h-[26rem] flex-col rounded-2xl border border-white/5 bg-surface-900/60 p-5">
              <AnimatePresence mode="wait">
                {!busy && !generation && (
                  <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
                    <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500/20 to-accent-500/20"><Sparkles size={24} className="text-brand-400" /></div>
                    <p className="text-sm text-slate-400">Your generated video will appear here.</p>
                  </motion.div>
                )}

                {isActive && (
                  <motion.div key="working" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
                    <motion.div className="relative h-16 w-16" animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
                      <div className="absolute inset-0 rounded-full border-2 border-brand-500/15" />
                      <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-brand-400 border-r-accent-400" />
                    </motion.div>
                    <div>
                      <p className="text-sm font-medium text-white">Generation Started</p>
                      <p className="mt-1 max-w-sm text-xs text-slate-500">
                        Your video is being processed in the background. You may safely navigate to another page, refresh,
                        close the browser, or log out — it will automatically appear in{' '}
                        <a href="/all-videos" className="text-brand-400 underline">All Videos</a> once completed.
                      </p>
                    </div>
                    {generation?.progress > 0 && (
                      <div className="w-48 h-1.5 overflow-hidden rounded-full bg-surface-700">
                        <div className="h-full bg-gradient-to-r from-brand-500 to-accent-400 transition-all" style={{ width: `${generation.progress}%` }} />
                      </div>
                    )}
                  </motion.div>
                )}

                {isDone && generation?.resultVideoUrl && (
                  <motion.div key="done" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col">
                    <div className="relative flex-1 overflow-hidden rounded-xl bg-black">
                      <video src={generation.resultVideoUrl} poster={generation.thumbnailUrl || undefined} controls autoPlay loop playsInline className="h-full w-full object-contain" />
                    </div>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <DownloadButton url={generation.resultVideoUrl} filename={`fusion-studio-video-${generation._id}.mp4`} />
                      <Button variant="secondary" onClick={startOver}>New generation</Button>
                    </div>
                  </motion.div>
                )}

                {isFailed && (
                  <motion.div key="failed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
                    <div className="grid h-14 w-14 place-items-center rounded-2xl bg-red-500/15"><AlertCircle size={24} className="text-red-400" /></div>
                    <div>
                      <p className="text-sm font-medium text-white">Generation failed</p>
                      <p className="mt-1 max-w-sm text-xs text-slate-400">{generation?.error || 'Something went wrong.'} No credits were charged.</p>
                    </div>
                    <Button variant="secondary" onClick={startOver}>Try again</Button>
                  </motion.div>
                )}

                {isCancelled && (
                  <motion.div key="cancelled" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
                    <div className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-500/15"><Square size={22} className="text-slate-400" /></div>
                    <div>
                      <p className="text-sm font-medium text-white">Generation cancelled</p>
                      <p className="mt-1 max-w-sm text-xs text-slate-400">You stopped this generation. No credits were charged.</p>
                    </div>
                    <Button variant="secondary" onClick={startOver}>Start a new generation</Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GenerationWorkspace;
