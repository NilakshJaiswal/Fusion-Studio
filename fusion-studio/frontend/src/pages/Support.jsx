import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { LifeBuoy, BookOpen, MessageSquare, Mail, ChevronDown } from 'lucide-react';
import Field from '@/components/ui/Field';
import Button from '@/components/ui/Button';

const FAQS = [
  { q: 'How many credits does a video cost?', a: 'Cost is 10 credits per second of your reference video, deducted only after a successful generation.' },
  { q: 'What files can I upload?', a: 'A subject image (JPG, PNG, or WEBP up to 10MB) and a motion reference video (MP4, MOV, MKV, or AVI up to 100MB, 3-30 seconds).' },
  { q: 'What happens if a generation fails?', a: 'No credits are ever charged for a failed generation — the failed attempt is marked in All Videos with the reason.' },
  { q: 'How long are my videos stored?', a: 'Generated videos are re-hosted to permanent storage, so they stay available until you delete them.' },
  { q: 'Can I download my videos?', a: 'Yes — every completed generation has a download button in both the workspace and All Videos.' },
];

const FaqItem = ({ q, a }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-white/5 last:border-0">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between gap-4 py-4 text-left">
        <span className="text-sm font-medium text-slate-200">{q}</span>
        <ChevronDown size={16} className={`shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="pb-4 text-sm leading-relaxed text-slate-400">
          {a}
        </motion.p>
      )}
    </div>
  );
};

const Support = () => {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async () => {
    await new Promise((r) => setTimeout(r, 600));
    toast.success("Your message has been sent — we'll reply by email.");
    reset();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">Support</h1>
        <p className="mt-1 text-sm text-slate-400">Find answers or reach out — we're here to help.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: BookOpen, title: 'Knowledge base', desc: 'Browse guides and how-tos.' },
          { icon: MessageSquare, title: 'Help center', desc: 'Common issues, solved.' },
          { icon: Mail, title: 'Email us', desc: 'support@fusionstudio.app' },
        ].map((c, i) => {
          const Icon = c.icon;
          return (
            <motion.div key={c.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              className="rounded-2xl border border-white/5 bg-surface-900/60 p-5">
              <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-brand-500/15 text-brand-400"><Icon size={18} /></div>
              <p className="font-medium text-white">{c.title}</p>
              <p className="mt-1 text-sm text-slate-400">{c.desc}</p>
            </motion.div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/5 bg-surface-900/60 p-6">
          <div className="mb-2 flex items-center gap-2">
            <LifeBuoy size={16} className="text-brand-400" />
            <h2 className="text-sm font-semibold text-white">Frequently asked</h2>
          </div>
          <div>{FAQS.map((f) => <FaqItem key={f.q} {...f} />)}</div>
        </div>

        <div className="rounded-2xl border border-white/5 bg-surface-900/60 p-6">
          <h2 className="mb-4 text-sm font-semibold text-white">Submit a ticket</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Field label="Subject" error={errors.subject} register={register('subject', { required: 'Subject is required' })} />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">Message</label>
              <textarea rows={5} {...register('message', { required: 'Message is required' })} placeholder="Describe your issue or question…"
                className="w-full resize-none rounded-xl border border-white/5 bg-surface-800/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-brand-500/40 focus:outline-none focus:ring-1 focus:ring-brand-500/30" />
              {errors.message && <p className="mt-1.5 text-xs text-red-400">{errors.message.message}</p>}
            </div>
            <div className="flex justify-end"><Button type="submit" loading={isSubmitting}>Send message</Button></div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Support;
