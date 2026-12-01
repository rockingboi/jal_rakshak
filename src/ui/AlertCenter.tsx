import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ShieldAlert, Sparkles, X } from 'lucide-react';
import { AUTO_DEMO_DURATION_SEC } from '../engine/scenarios';
import { useSimStore } from '../store/useSimStore';

export function AlertCenter() {
  const sim = useSimStore((s) => s.sim);
  const toasts = useSimStore((s) => s.toasts);
  const autoDemo = useSimStore((s) => s.autoDemo);
  const dismissToast = useSimStore((s) => s.dismissToast);

  const criticalBanner =
    sim.activeAlert &&
    (sim.activeAlert.severity === 'critical' ||
      sim.lastRuleId === 'RULE_3_RESERVOIR_SAFE_MIN');

  const demoPct = Math.min(100, (autoDemo.elapsedSec / AUTO_DEMO_DURATION_SEC) * 100);

  return (
    <>
      {/* Top-Center Banners (Critical Alert, Auto Demo, Sensor Tour) */}
      <div className="pointer-events-none fixed left-1/2 top-[4.5rem] z-30 flex w-full max-w-2xl -translate-x-1/2 flex-col gap-2 px-4">
        <AnimatePresence>
          {criticalBanner && sim.activeAlert && (
            <motion.div
              key={sim.activeAlert.title}
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-2.5 shadow-xl backdrop-blur-md ${
                sim.activeAlert.severity === 'critical'
                  ? 'border-red-500/60 bg-red-950/85 text-red-100'
                  : 'border-amber-400/60 bg-amber-950/85 text-amber-100'
              }`}
            >
              {sim.activeAlert.severity === 'critical' ? (
                <ShieldAlert className="h-5 w-5 shrink-0 text-red-400 animate-pulse" />
              ) : (
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
              )}
              <div className="text-xs">
                <span className="font-bold uppercase tracking-wide mr-2">
                  {sim.activeAlert.title}:
                </span>
                <span>{sim.activeAlert.message}</span>
              </div>
            </motion.div>
          )}

          {autoDemo.active && (
            <motion.div
              key="demo-narration"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="pointer-events-auto rounded-xl border border-teal-400/50 bg-slate-950/88 px-4 py-2.5 shadow-2xl backdrop-blur-md"
            >
              <div className="flex items-center justify-between text-xs font-bold text-teal-300 mb-1">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  AUTO DEMO — {autoDemo.currentTitle}
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {Math.floor(autoDemo.elapsedSec)}s / {AUTO_DEMO_DURATION_SEC}s
                </span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{autoDemo.currentCaption}</p>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-teal-400 to-cyan-400 transition-all duration-300"
                  style={{ width: `${demoPct}%` }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Floating Alert Toasts */}
      <div className="pointer-events-none fixed right-[19.5rem] top-[4.6rem] z-30 flex w-72 flex-col gap-2">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              className={`pointer-events-auto flex items-start justify-between gap-2 rounded-xl border p-2.5 text-xs shadow-lg backdrop-blur-md ${
                t.severity === 'critical'
                  ? 'border-red-500/50 bg-red-950/80 text-red-100'
                  : t.severity === 'warning'
                  ? 'border-amber-400/50 bg-amber-950/80 text-amber-100'
                  : 'border-teal-400/40 bg-slate-900/85 text-slate-100'
              }`}
            >
              <div>
                <div className="font-bold">{t.title}</div>
                <div className="text-[11px] opacity-90">{t.message}</div>
              </div>
              <button
                onClick={() => dismissToast(t.id)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
