const Field = ({ label, error, register, className = '', ...props }) => (
  <div className={className}>
    {label && <label className="mb-1.5 block text-sm font-medium text-slate-300">{label}</label>}
    <input
      {...register}
      {...props}
      className={`w-full rounded-xl border bg-surface-800/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-1 ${
        error ? 'border-red-500/50 focus:ring-red-500/40' : 'border-white/5 focus:border-brand-500/40 focus:ring-brand-500/30'
      }`}
    />
    {error && <p className="mt-1.5 text-xs text-red-400">{error.message}</p>}
  </div>
);

export default Field;
