import { motion } from 'framer-motion';
import { PlayCircle, FileText, Rocket, HelpCircle, Clock, ArrowUpRight } from 'lucide-react';

const TUTORIALS = [
  { title: 'Your first motion-control video', duration: '4 min', desc: 'Upload an image and a reference video, then generate your first result.', icon: Rocket, tag: 'Quick start', videoUrl: 'https://vimeo.com/1209547014?fl=ip&fe=ec' },
  { title: 'Choosing a good reference video', duration: '6 min', desc: 'What makes motion transfer clean — framing, length, and subject clarity.', icon: PlayCircle, tag: 'Video', videoUrl: 'https://vimeo.com/1211576198?fl=ip&fe=ec' },
  { title: 'Writing effective prompts', duration: '5 min', desc: 'How optional prompts steer the result without fighting the motion.', icon: FileText, tag: 'Guide', videoUrl: 'https://vimeo.com/1210585745?fl=ip&fe=ec' },
  { title: 'Managing credits & videos', duration: '3 min', desc: 'Track spend, re-download past work, and keep your library tidy.', icon: PlayCircle, tag: 'Video', videoUrl: 'https://vimeo.com/1123898957?fl=ip&fe=ec' },
];

const RESOURCES = [
  { title: 'Documentation', desc: 'Full written guides for every feature.', icon: FileText },
  { title: 'Quick start checklist', desc: 'Six steps from signup to first download.', icon: Rocket },
  { title: 'FAQ', desc: 'Answers to the most common questions.', icon: HelpCircle },
];

const Training = () => (
  <div className="space-y-8">
    <div>
      <h1 className="font-display text-2xl font-semibold text-white">Training</h1>
      <p className="mt-1 text-sm text-slate-400">Learn to get the most out of AI generation.</p>
    </div>

    <div>
      <h2 className="mb-4 text-sm font-semibold text-white">Video tutorials</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {TUTORIALS.map((t, i) => {
          const Icon = t.icon;
          return (
            <motion.a
              key={t.title}
              href={t.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="group flex gap-4 rounded-2xl border border-white/5 bg-surface-900/60 p-5 text-left hover:border-brand-500/30"
            >
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-400"><Icon size={20} /></div>
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-2">
                  <span className="rounded-full bg-surface-800 px-2 py-0.5 text-[10px] font-medium text-slate-400">{t.tag}</span>
                  <span className="flex items-center gap-1 text-[11px] text-slate-500"><Clock size={11} /> {t.duration}</span>
                </div>
                <p className="font-medium text-white">{t.title}</p>
                <p className="mt-1 text-sm text-slate-400">{t.desc}</p>
              </div>
            </motion.a>
          );
        })}
      </div>
    </div>

    <div>
      <h2 className="mb-4 text-sm font-semibold text-white">Documentation & guides</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {RESOURCES.map((r, i) => {
          const Icon = r.icon;
          return (
            <motion.a key={r.title} href="#" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              className="group rounded-2xl border border-white/5 bg-surface-900/60 p-5 hover:border-brand-500/30">
              <div className="mb-3 flex items-center justify-between">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-surface-800 text-slate-300"><Icon size={18} /></div>
                <ArrowUpRight size={16} className="text-slate-600 group-hover:text-brand-400" />
              </div>
              <p className="font-medium text-white">{r.title}</p>
              <p className="mt-1 text-sm text-slate-400">{r.desc}</p>
            </motion.a>
          );
        })}
      </div>
    </div>
  </div>
);

export default Training;
