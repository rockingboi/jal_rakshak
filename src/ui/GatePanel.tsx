import { Wrench } from 'lucide-react';
import { useSimStore } from '../store/useSimStore';

export function GatePanel() {
  const sim = useSimStore((s) => s.sim);
  const setMode = useSimStore((s) => s.setMode);
  const setManualGateTarget = useSimStore((s) => s.setManualGateTarget);
  const restoreAllSensorsAndComms = useSimStore((s) => s.restoreAllSensorsAndComms);

  const pct = sim.gateOpening;
  const targetPct = sim.targetGateOpening;

  // Semi-circle radial arc length = PI * 70 ≈ 219.91
  const arcLen = Math.PI * 70;
  const dashOffset = arcLen - (arcLen * pct) / 100;

  // Compute target tick mark position along semi-circle (180 deg -> 0 deg)
  const targetAngle = Math.PI * (1 - targetPct / 100);
  const cx = 90;
  const cy = 90;
  const tx1 = cx + 61 * Math.cos(targetAngle);
  const ty1 = cy - 61 * Math.sin(targetAngle);
  const tx2 = cx + 79 * Math.cos(targetAngle);
  const ty2 = cy - 79 * Math.sin(targetAngle);

  const gaugeColor =
    sim.mode === 'FAIL_SAFE'
      ? '#f43f5e'
      : sim.mode === 'MANUAL'
      ? '#7bd0ff'
      : '#4fdbc8';

  return (
    <section className="hud-glass rounded-xl p-3.5 flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-medium text-[#dde2f3]">
          Sluice Gate Actuator
        </h2>
        <span className="font-mono text-[10px] tracking-wider text-[#4fdbc8]">SERVO-01</span>
      </div>

      {/* Stitch 180-deg Radial Arc SVG Gauge */}
      <div className="relative flex flex-col items-center justify-center py-0.5">
        <svg className="h-24 w-44" viewBox="0 0 180 105">
          {/* Background Track */}
          <path
            d="M 20 90 A 70 70 0 0 1 160 90"
            fill="none"
            stroke="rgba(60, 73, 71, 0.5)"
            strokeLinecap="round"
            strokeWidth="10"
          />
          {/* Active Opening Arc */}
          <path
            d="M 20 90 A 70 70 0 0 1 160 90"
            fill="none"
            stroke={gaugeColor}
            strokeDasharray={arcLen}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            strokeWidth="10"
            className="transition-all duration-300"
          />
          {/* Target Tick Mark */}
          <line
            x1={tx1}
            y1={ty1}
            x2={tx2}
            y2={ty2}
            stroke="#4edea3"
            strokeLinecap="round"
            strokeWidth="2.5"
          />
        </svg>
        <div className="absolute bottom-1 flex flex-col items-center">
          <span className="font-mono text-2xl font-semibold text-[#dde2f3] tabular-nums leading-none">
            {pct.toFixed(0)}%
          </span>
          <span className="mt-1 font-mono text-[10px] tracking-wider text-[#bbcac6] tabular-nums">
            OPENING • TARGET {targetPct.toFixed(0)}%
          </span>
        </div>
      </div>

      {/* AUTO / MANUAL Segmented Control */}
      <div className="grid grid-cols-2 rounded-lg bg-[#161c28]/90 p-0.5 border border-[#3c4947]/55">
        <button
          type="button"
          onClick={() => setMode('AUTO')}
          className={`rounded py-1 font-mono text-[11px] font-semibold tracking-wider transition-all ${
            sim.mode === 'AUTO'
              ? 'bg-[#14b8a6] text-[#00423b]'
              : 'text-[#bbcac6] hover:text-[#dde2f3]'
          }`}
        >
          AUTO
        </button>
        <button
          type="button"
          onClick={() => setMode('MANUAL')}
          className={`rounded py-1 font-mono text-[11px] font-semibold tracking-wider transition-all ${
            sim.mode === 'MANUAL'
              ? 'bg-[#00a6e0] text-[#001e2c]'
              : 'text-[#bbcac6] hover:text-[#dde2f3]'
          }`}
        >
          MANUAL
        </button>
      </div>

      {sim.mode === 'FAIL_SAFE' && (
        <button
          type="button"
          onClick={() => {
            restoreAllSensorsAndComms();
            setMode('AUTO');
          }}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-[#f43f5e]/20 border border-[#f43f5e]/60 px-2.5 py-1.5 font-mono text-[10px] font-semibold text-[#ffb4ab] hover:bg-[#f43f5e]/30"
        >
          <Wrench className="h-3.5 w-3.5" />
          Restore Faults &amp; Resume AUTO
        </button>
      )}

      {/* Manual Override Slider */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between font-mono text-[10px] text-[#bbcac6]">
          <span>Manual Override</span>
          <span className="text-[#4fdbc8] tabular-nums">{sim.manualGateTarget.toFixed(0)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={sim.manualGateTarget}
          onChange={(e) => setManualGateTarget(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#242a36] accent-[#4fdbc8]"
        />
      </div>
    </section>
  );
}
