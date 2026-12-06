import React from 'react';
import { Lock, RotateCcw, Sliders } from 'lucide-react';
import { useSimStore } from '../store/useSimStore';

function getGateStateLabel(actual: number, target: number): string {
  if (actual <= 1.5 && target <= 1.5) return 'Closed';
  if (target - actual > 1.5) return 'Opening';
  if (actual - target > 1.5) return 'Closing';
  if (actual >= 95) return 'Fully open';
  return 'Partially open';
}

export const GateGauge: React.FC = () => {
  const gateOpening = useSimStore((s) => s.sim.gateOpening);
  const targetGateOpening = useSimStore((s) => s.sim.targetGateOpening);
  const manualGateTarget = useSimStore((s) => s.sim.manualGateTarget);
  const mode = useSimStore((s) => s.sim.mode);
  const setMode = useSimStore((s) => s.setMode);
  const setManualGateTarget = useSimStore((s) => s.setManualGateTarget);
  const restoreAllSensorsAndComms = useSimStore((s) => s.restoreAllSensorsAndComms);

  const clampedActual = Math.max(0, Math.min(100, gateOpening));
  const clampedTarget = Math.max(0, Math.min(100, targetGateOpening));
  const stateLabel = getGateStateLabel(clampedActual, clampedTarget);

  // Semicircle geometry (radius 84, center 110,104)
  const r = 84;
  const cx = 110;
  const cy = 104;
  const arcLen = Math.PI * r;
  const actualOffset = arcLen * (1 - clampedActual / 100);

  // Target needle endpoint on arc
  const targetRad = Math.PI * (1 - clampedTarget / 100);
  const tx = cx + r * Math.cos(targetRad);
  const ty = cy - r * Math.sin(targetRad);

  const gaugeColor =
    mode === 'FAIL_SAFE'
      ? 'var(--status-critical)'
      : clampedActual > 75
        ? 'var(--status-warning)'
        : 'var(--accent)';

  return (
    <div className="saas-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold" style={{ color: 'var(--text)' }}>
            Gate Status &amp; Actuator Control
          </h3>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            S8 Linear Encoder Feedback vs Decision Target
          </p>
        </div>

        {/* AUTO / MANUAL Toggle */}
        <div
          className="inline-flex items-center rounded-xl border p-1"
          style={{
            backgroundColor: 'var(--surface-muted)',
            borderColor: 'var(--border)',
          }}
          role="group"
          aria-label="Gate control mode"
        >
          {(['AUTO', 'MANUAL'] as const).map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className="rounded-lg px-3 py-1 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'transparent',
                  color: active ? '#ffffff' : 'var(--muted)',
                }}
              >
                {m}
              </button>
            );
          })}
        </div>
      </div>

      {/* Semicircle SVG Gauge */}
      <div className="mt-4 flex flex-col items-center">
        <svg viewBox="0 0 220 124" className="w-full max-w-[260px]" aria-label="Gate opening gauge">
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="var(--surface-muted)"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke={gaugeColor}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={arcLen}
            strokeDashoffset={actualOffset}
            style={{ transition: 'stroke-dashoffset 320ms ease, stroke 300ms ease' }}
          />
          {/* Target Marker */}
          <circle
            cx={tx}
            cy={ty}
            r="5"
            fill="var(--surface)"
            stroke="var(--text)"
            strokeWidth="2.5"
          />
          <text
            x={cx}
            y={cy - 22}
            textAnchor="middle"
            className="text-3xl font-bold tabular-nums"
            fill="var(--text)"
          >
            {clampedActual.toFixed(0)}%
          </text>
          <text
            x={cx}
            y={cy - 2}
            textAnchor="middle"
            className="text-xs font-semibold"
            fill={gaugeColor}
          >
            {stateLabel}
          </text>
        </svg>

        <div
          className="mt-1 flex w-full max-w-[260px] items-center justify-between text-xs tabular-nums"
          style={{ color: 'var(--muted)' }}
        >
          <span>
            Actual: <strong style={{ color: 'var(--text)' }}>{clampedActual.toFixed(1)}%</strong>
          </span>
          <span>
            Target: <strong style={{ color: 'var(--text)' }}>{clampedTarget.toFixed(1)}%</strong>
          </span>
        </div>
      </div>

      {/* Manual Gate Slider (only enabled in MANUAL mode) */}
      <div
        className="mt-5 rounded-xl border p-3.5"
        style={{
          backgroundColor: 'var(--surface-muted)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: 'var(--text)' }}>
            {mode === 'MANUAL' ? (
              <Sliders className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            ) : (
              <Lock className="h-3.5 w-3.5" style={{ color: 'var(--muted)' }} />
            )}
            Manual Gate Override
          </span>
          <span className="font-semibold tabular-nums" style={{ color: 'var(--text)' }}>
            {manualGateTarget.toFixed(0)}%
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={manualGateTarget}
          disabled={mode !== 'MANUAL'}
          onChange={(e) => setManualGateTarget(Number(e.target.value))}
          aria-label="Manual gate opening percentage"
          className="w-full accent-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
        />

        <div className="mt-1.5 flex items-center justify-between text-[11px]" style={{ color: 'var(--muted)' }}>
          <span>
            {mode === 'MANUAL'
              ? 'Manual slider active: adjust sluice opening directly.'
              : mode === 'FAIL_SAFE'
                ? 'Gate frozen in FAIL_SAFE until faults are cleared.'
                : 'Switch mode to MANUAL to unlock slider.'}
          </span>
          {mode === 'FAIL_SAFE' && (
            <button
              type="button"
              onClick={restoreAllSensorsAndComms}
              className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <RotateCcw className="h-3 w-3" />
              Restore Faults
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
