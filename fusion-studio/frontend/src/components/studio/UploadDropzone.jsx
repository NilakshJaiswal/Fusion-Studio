import { useRef, useState, useCallback } from 'react';
import { UploadCloud, X, Image as ImageIcon, Film } from 'lucide-react';

const UploadDropzone = ({ kind, file, onSelect, onClear }) => {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  const isImage = kind === 'image';
  const accept = isImage ? 'image/jpeg,image/png,image/webp' : 'video/mp4,video/quicktime,video/x-matroska,video/x-msvideo';
  const maxBytes = isImage ? 10 * 1024 * 1024 : 100 * 1024 * 1024;
  const maxLabel = isImage ? '10MB' : '100MB';

  const validateAndSet = useCallback((picked) => {
    if (!picked) return;
    const okType = isImage
      ? ['image/jpeg', 'image/png', 'image/webp'].includes(picked.type)
      : ['video/mp4', 'video/quicktime', 'video/x-matroska', 'video/x-msvideo'].includes(picked.type);

    if (!okType) {
      onClear();
      return alert(`Please choose a valid ${isImage ? 'image (JPG, PNG, WEBP)' : 'video (MP4, MOV, MKV, AVI)'} file.`);
    }
    if (picked.size > maxBytes) {
      onClear();
      return alert(`That ${kind} is too large. Maximum size is ${maxLabel}.`);
    }

    setPreviewUrl(URL.createObjectURL(picked));
    onSelect(picked);
  }, [isImage, maxBytes, maxLabel, kind, onSelect, onClear]);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    validateAndSet(e.dataTransfer.files?.[0]);
  }, [validateAndSet]);

  const clear = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (inputRef.current) inputRef.current.value = '';
    onClear();
  };

  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300">
        {isImage ? <ImageIcon size={16} className="text-brand-400" /> : <Film size={16} className="text-accent-400" />}
        {isImage ? 'Subject image' : 'Motion reference video'}
      </div>

      {!file ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex h-44 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed transition-colors ${
            dragging ? 'border-brand-500/60 bg-brand-500/5' : 'border-white/10 bg-surface-800/40 hover:border-white/20'
          }`}
        >
          <UploadCloud size={26} className="text-slate-500" />
          <span className="text-sm text-slate-400">Drag & drop or <span className="text-brand-400">browse</span></span>
          <span className="text-xs text-slate-600">{isImage ? 'JPG, PNG, WEBP' : 'MP4, MOV, MKV, AVI'} · up to {maxLabel}</span>
        </button>
      ) : (
        <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-white/10 bg-surface-800">
          {isImage ? (
            <img src={previewUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <video src={previewUrl} className="h-full w-full object-cover" muted playsInline />
          )}
          <button type="button" onClick={clear} className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg bg-black/60 text-white backdrop-blur hover:bg-black/80" aria-label={`Remove ${kind}`}>
            <X size={16} />
          </button>
          <div className="absolute bottom-0 inset-x-0 truncate bg-gradient-to-t from-black/80 to-transparent px-3 py-2 text-xs text-slate-200">{file.name}</div>
        </div>
      )}

      <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={(e) => validateAndSet(e.target.files?.[0])} />
    </div>
  );
};

export default UploadDropzone;
