import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import { Search, Play, Trash2, Clock, CheckCircle2, XCircle, Loader2, Film, ArrowUpDown, Check, Link2, Square, RotateCcw } from 'lucide-react';
import api from '@/services/api';
import VideoModal from '@/components/studio/VideoModal';
import DownloadButton from '@/components/ui/DownloadButton';
import Button from '@/components/ui/Button';

const STATUS_BADGE = {
  completed: { icon: CheckCircle2, label: 'Completed', cls: 'text-emerald-400 bg-emerald-500/10' },
  failed: { icon: XCircle, label: 'Failed', cls: 'text-red-400 bg-red-500/10' },
  cancelled: { icon: Square, label: 'Cancelled', cls: 'text-slate-400 bg-slate-500/10' },
  processing: { icon: Loader2, label: 'Processing', cls: 'text-brand-400 bg-brand-500/10', spin: true },
  queued: { icon: Clock, label: 'Queued', cls: 'text-amber-400 bg-amber-500/10' },
  uploading: { icon: Loader2, label: 'Uploading', cls: 'text-slate-400 bg-slate-500/10', spin: true },
};

const ACTIVE_STATUSES = ['pending', 'uploading', 'queued', 'processing'];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'size_desc', label: 'Largest file size' },
  { value: 'size_asc', label: 'Smallest file size' },
  { value: 'duration_desc', label: 'Longest generation time' },
  { value: 'duration_asc', label: 'Shortest generation time' },
  { value: 'title_asc', label: 'A \u2192 Z (Title)' },
  { value: 'title_desc', label: 'Z \u2192 A (Title)' },
];

const CLIENT_SORT_KEYS = new Set(['title_asc', 'title_desc']);
const SORT_STORAGE_KEY = 'campaigns_sort_preference';
const AUTO_REFRESH_MS = 7000;

const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

const fmtBytes = (bytes) => {
  if (!bytes) return null;
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;
};

const fmtDuration = (sec) => (sec ? `${sec.toFixed(1)}s` : null);

const copyShareLink = async (url) => {
  try {
    await navigator.clipboard.writeText(url);
    toast.success('Link copied to clipboard');
  } catch {
    toast.error('Could not copy the link');
  }
};

const urlToFile = async (url, filename) => {
  const res = await fetch(url);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type });
};

const campaignTitle = (g) => (g.prompt && g.prompt.trim() ? g.prompt.trim() : 'Untitled Video');

const useClickOutside = (onOutside) => {
  const ref = useRef(null);
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) onOutside(); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onOutside]);
  return ref;
};

const SortDropdown = ({ value, onChange, disabled }) => {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false));
  const current = SORT_OPTIONS.find((o) => o.value === value);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        className="flex items-center gap-2 rounded-xl border border-white/5 bg-surface-800/60 px-3.5 py-2 text-sm text-slate-200 hover:border-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <ArrowUpDown size={15} className="text-slate-500" />
        <span className="hidden sm:inline">{current ? current.label : 'Sort by'}</span>
        <span className="sm:hidden">Sort</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 z-30 mt-2 w-56 overflow-hidden rounded-2xl border border-white/10 bg-surface-800 py-1.5 shadow-2xl shadow-black/40"
          >
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className="flex w-full items-center justify-between gap-2 px-4 py-2 text-left text-sm text-slate-300 hover:bg-white/5 hover:text-white"
              >
                {opt.label}
                {opt.value === value && <Check size={14} className="text-brand-400" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Campaigns = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(urlSearch);

  const [sort, setSort] = useState(() => {
    try {
      const saved = localStorage.getItem(SORT_STORAGE_KEY);
      return SORT_OPTIONS.some((o) => o.value === saved) ? saved : 'newest';
    } catch {
      return 'newest';
    }
  });

  const [active, setActive] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [retryingId, setRetryingId] = useState(null);

  const debounceRef = useRef(null);
  const mountedRef = useRef(false);

  const fetchPage = useCallback(async (page, searchTerm, sortValue, { silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const serverSort = CLIENT_SORT_KEYS.has(sortValue) ? 'newest' : sortValue;
      const { data } = await api.get('/generations', {
        params: { page, limit: 12, search: searchTerm || undefined, sort: serverSort },
      });
      setItems(data.generations);
      setPagination(data.pagination);
    } catch (err) {
      if (!silent) toast.error(err.response?.data?.message || 'Could not load your videos.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => { setSearch(urlSearch); }, [urlSearch]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearchParams(search ? { search } : {}, { replace: true });
      fetchPage(1, search, sort);
    }, 350);
    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    if (!mountedRef.current) { mountedRef.current = true; return; }
    fetchPage(1, search, sort);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort]);

  useEffect(() => {
    const hasActive = items.some((g) => ACTIVE_STATUSES.includes(g.status));
    if (!hasActive) return undefined;
    const interval = setInterval(() => {
      fetchPage(pagination.page, search, sort, { silent: true });
    }, AUTO_REFRESH_MS);
    return () => clearInterval(interval);
  }, [items, pagination.page, search, sort, fetchPage]);

  const handleSortChange = (value) => {
    setSort(value);
    try {
      localStorage.setItem(SORT_STORAGE_KEY, value);
    } catch {
      // storage unavailable — sort still works for this session
    }
  };

  const displayItems = useMemo(() => {
    if (!CLIENT_SORT_KEYS.has(sort)) return items;
    const dir = sort === 'title_asc' ? 1 : -1;
    return [...items].sort((a, b) =>
      campaignTitle(a).toLowerCase().localeCompare(campaignTitle(b).toLowerCase()) * dir
    );
  }, [items, sort]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this video? This also removes its files and cannot be undone.')) return;
    setDeletingId(id);
    try {
      await api.delete(`/generations/${id}`);
      setItems((prev) => prev.filter((g) => g._id !== id));
      toast.success('Video deleted');
      fetchPage(pagination.page, search, sort);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleRetry = async (g) => {
    setRetryingId(g._id);
    try {
      const [imageFile, videoFile] = await Promise.all([
        urlToFile(g.sourceImageUrl, 'retry-image'),
        urlToFile(g.sourceVideoUrl, 'retry-video.mp4'),
      ]);

      const form = new FormData();
      form.append('image', imageFile);
      form.append('video', videoFile);
      form.append('prompt', g.prompt || '');
      form.append('generationType', g.generationType || 'motion_control');
      if (g.requestedResolution) form.append('resolution', g.requestedResolution);

      await api.post('/generations', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Retrying — your video has been resubmitted.');
      fetchPage(pagination.page, search, sort);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not retry this generation.');
    } finally {
      setRetryingId(null);
    }
  };

  const goToPage = (page) => {
    if (page < 1 || page > pagination.pages) return;
    fetchPage(page, search, sort);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">All Videos</h1>
          <p className="mt-1 text-sm text-slate-400">
            {pagination.total > 0 ? `${pagination.total} video${pagination.total === 1 ? '' : 's'}` : 'Your generated videos live here.'}
          </p>
        </div>

        <div className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by prompt…"
              className="w-full rounded-xl border border-white/5 bg-surface-800/60 py-2 pl-9 pr-3 text-sm text-slate-200 placeholder:text-slate-500 focus:border-brand-500/40 focus:outline-none focus:ring-1 focus:ring-brand-500/30" />
          </div>
          <SortDropdown value={sort} onChange={handleSortChange} disabled={items.length === 0 && !loading && !search} />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-64 animate-pulse rounded-2xl border border-white/5 bg-surface-800/40" />)}
        </div>
      ) : displayItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 bg-surface-900/40 py-20 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-500/10"><Film size={24} className="text-brand-400" /></div>
          <p className="text-sm text-slate-400">{search ? `No videos match "${search}".` : 'No videos yet.'}</p>
          {!search && <a href="/studio" className="text-sm font-medium text-brand-400 hover:text-brand-300">Create your first video →</a>}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {displayItems.map((g, i) => {
              const badge = STATUS_BADGE[g.status] || STATUS_BADGE.queued;
              const BadgeIcon = badge.icon;
              const playable = g.status === 'completed' && g.resultVideoUrl;
              const sizeLabel = fmtBytes(g.fileSizeBytes);
              const durationLabel = fmtDuration(g.durationSeconds);

              return (
                <motion.div key={g._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.3) }}
                  className="group overflow-hidden rounded-2xl border border-white/5 bg-surface-900/60">
                  <div className="relative aspect-video overflow-hidden bg-black">
                    {playable ? (
                      <>
                        <video src={g.resultVideoUrl} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                        <button onClick={() => setActive(g)} className="absolute inset-0 grid place-items-center bg-black/20 opacity-0 transition-opacity group-hover:opacity-100" aria-label="Play">
                          <span className="grid h-12 w-12 place-items-center rounded-full bg-white/90 text-surface-950"><Play size={20} className="ml-0.5" /></span>
                        </button>
                      </>
                    ) : g.sourceImageUrl && g.sourceImageUrl !== 'pending' ? (
                      <img src={g.sourceImageUrl} alt="" className="h-full w-full object-cover opacity-60" />
                    ) : (
                      <div className="grid h-full place-items-center"><Film size={28} className="text-slate-700" /></div>
                    )}
                    <span className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium ${badge.cls}`}>
                      <BadgeIcon size={12} className={badge.spin ? 'animate-spin' : ''} />{badge.label}
                    </span>
                    <span className="absolute right-2 top-2 rounded-full bg-black/50 px-2 py-1 text-[10px] font-medium text-slate-200 backdrop-blur">
                      {g.generationType === 'animate_replace' ? 'Animate Replace' : 'Motion Control'}
                    </span>
                  </div>

                  <div className="p-3.5">
                    <p className="truncate text-sm text-slate-200">{campaignTitle(g)}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {fmtDate(g.createdAt)}
                      {durationLabel && <span> · {durationLabel}</span>}
                      {g.resolution && <span> · {g.resolution}</span>}
                      {sizeLabel && <span> · {sizeLabel}</span>}
                      {g.creditsSpent != null && <span> · {g.creditsSpent} credits</span>}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      {playable && (
                        <>
                          <button onClick={() => setActive(g)} className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"><Play size={13} /> Play</button>
                          <DownloadButton
                            url={g.resultVideoUrl}
                            filename={`fusion-studio-video-${g._id}.mp4`}
                            variant="secondary"
                            className="!px-2.5 !py-1.5 !text-xs !rounded-lg !shadow-none"
                          />
                          <button onClick={() => copyShareLink(g.resultVideoUrl)} className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10" aria-label="Copy share link">
                            <Link2 size={13} />
                          </button>
                        </>
                      )}
                      {g.status === 'failed' && (
                        <button
                          onClick={() => handleRetry(g)}
                          disabled={retryingId === g._id}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50"
                        >
                          {retryingId === g._id ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
                          {retryingId === g._id ? 'Retrying…' : 'Retry'}
                        </button>
                      )}
                      <button onClick={() => handleDelete(g._id)} disabled={deletingId === g._id} className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50">
                        {deletingId === g._id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button variant="ghost" onClick={() => goToPage(pagination.page - 1)} disabled={pagination.page <= 1}>Previous</Button>
              <span className="px-2 text-sm text-slate-400">Page {pagination.page} of {pagination.pages}</span>
              <Button variant="ghost" onClick={() => goToPage(pagination.page + 1)} disabled={pagination.page >= pagination.pages}>Next</Button>
            </div>
          )}
        </>
      )}

      <VideoModal generation={active} onClose={() => setActive(null)} />
    </div>
  );
};

export default Campaigns;
