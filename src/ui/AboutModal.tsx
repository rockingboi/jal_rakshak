import { AnimatePresence, motion } from 'framer-motion';
import { GraduationCap, Users, Waves, X } from 'lucide-react';
import { useSimStore } from '../store/useSimStore';

const TEAM_MEMBERS = [
  'Garv Katara',
  'Amisha',
  'Tanisha Goyal',
  'Gargi Lohia',
  'Pravendra Jasawat',
];

export function AboutModal() {
  const open = useSimStore((s) => s.aboutModalOpen);
  const setOpen = useSimStore((s) => s.setAboutModalOpen);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-lg rounded-2xl p-6 text-slate-100"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/20 border border-teal-400/40 text-teal-300">
                  <Waves className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">About JalRaksha</h2>
                  <p className="text-xs text-teal-300">B.Tech CSE Final-Year Project — Group G303</p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-slate-300 mb-4">
              <strong>JalRaksha</strong> is a sensor-driven automatic dam sluice gate digital twin
              designed to protect downstream river ecosystems by maintaining minimum Environmental
              Flow (E-flow), dissolved oxygen, and breeding-season habitat while safeguarding
              upstream reservoir storage and flood safety.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 mb-4">
              <div className="glass-card rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300 mb-1">
                  <GraduationCap className="h-4 w-4" />
                  Institution &amp; Supervision
                </div>
                <div className="text-xs text-white font-semibold">GLA University, Mathura</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Project Group: <span className="text-slate-200 font-mono">G303</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Supervisor: <span className="text-teal-200 font-medium">Mr. Rick Chatterjee</span>
                </div>
              </div>

              <div className="glass-card rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-300 mb-1">
                  <Users className="h-4 w-4" />
                  Team Members
                </div>
                <ul className="space-y-0.5 text-xs text-slate-200">
                  {TEAM_MEMBERS.map((name) => (
                    <li key={name}>• {name}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 text-[11px] text-slate-400">
              Built with React 18, Three.js (@react-three/fiber &amp; drei), Zustand, Recharts,
              Framer Motion, and Tailwind CSS. Decision engine verified with Vitest.
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
