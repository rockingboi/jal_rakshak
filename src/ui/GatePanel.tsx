import { Sliders, Wrench } from 'lucide-react';
import { useSimStore } from '../store/useSimStore';

export function GatePanel() {
  const sim = useSimStore((s) => s.sim);
  const setMode = useSimStore((s) => s.setMode);
  const setManualGateTarget = useSimStore((s) => s.setManualGateTarget);
  const restoreAllSensorsAndComms = useSimStore((s) => s.restoreAllSensorsAndComms);

  const pct = sim.gateOpening;
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  const gaugeColor =
    sim.mode === 'FAIL_SAFE'
      ? '#ef4444'
      : sim.mode === 'MANUAL'
      ? '#3b82f6'
      : pct > 0
      ? '#2dd4bf'
      : '#64748b';

  return (
    <div className="glass-panel rounded-2xl p-3">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-300">
          <Sliders className="h-3.5 w-3.5" />
          Sluice Gate Actuator
        </h2>
        <span className="font-mono text-[10px] text-slate-400">
          Target: {sim.targetGateOpening.toFixed(0)}%
        </span>
      </div>

      <div className="flex items-center gap-3">
        {/* Animated Circular Opening Gauge */}
        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
          <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
            <circle
              cx="48"
              cy="48"
              r={radius}
              stroke="rgba(51,65,85,0.65)"
              strokeWidth="8"
              fill="none"
            />
            <circle
              cx="48"
              cy="48"
              r={radius}
              stroke={gaugeColor}
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="font-mono text-lg font-bold text-white">{pct.toFixed(0)}%</span>
            <span className="text-[9px] uppercase tracking-wider text-slate-400">Open</span>
          </div>
        </div>

        {/* Mode Selector & Manual Recovery */}
        <div className="flex flex-1 flex-col gap-2">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-900/80 p-1 border border-slate-700/70">
            <button
              onClick={() => setMode('AUTO')}
              className={`rounded-lg py-1 text-xs font-semibold transition ${
                sim.mode === 'AUTO'
                  ? 'bg-teal-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              AUTO
            </button>
            <button
              onClick={() => setMode('MANUAL')}
              className={`rounded-lg py-1 text-xs font-semibold transition ${
                sim.mode === 'MANUAL'
                  ? 'bg-blue-500 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              MANUAL
            </button>
          </div>

          {sim.mode === 'FAIL_SAFE' && (
            <button
              onClick={() => {
                restoreAllSensorsAndComms();
                setMode('AUTO');
              }}
              className="flex items-center justify-center gap-1 rounded-lg bg-red-500/25 border border-red-400/50 px-2 py-1 text-[11px] font-semibold text-red-200 hover:bg-red-500/35"
            >
              <Wrench className="h-3 w-3" />
              Restore Faults & Resume AUTO
            </button>
          )}

          {/* Manual Slider (enabled in MANUAL mode or clicking moves to MANUAL) */}
          <div>
            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
              <span>Manual Gate Override</span>
              <span className="font-mono text-blue-300">{sim.manualGateTarget.toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={sim.manualGateTarget}
              onChange={(e) => setManualGateTarget(Number(e.target.value))}
              className="w-full accent-blue-500 cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
