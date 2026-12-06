import React, { useState } from 'react';
import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useSimStore } from '../store/useSimStore';

interface NumberFieldProps {
  label: string;
  unit?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}

const NumberField: React.FC<NumberFieldProps> = ({
  label,
  unit,
  value,
  min,
  max,
  step,
  onChange,
}) => (
  <label className="block">
    <span className="mb-1 flex items-center justify-between text-[11px] font-medium" style={{ color: 'var(--muted)' }}>
      <span>{label}</span>
      {unit && <span>{unit}</span>}
    </span>
    <input
      type="number"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => {
        const parsed = Number(e.target.value);
        if (Number.isFinite(parsed)) onChange(parsed);
      }}
      className="w-full rounded-xl border px-3 py-1.5 text-xs font-semibold tabular-nums"
      style={{
        backgroundColor: 'var(--surface-muted)',
        borderColor: 'var(--border)',
        color: 'var(--text)',
      }}
    />
  </label>
);

export const SettingsPanel: React.FC = () => {
  const thresholds = useSimStore((s) => s.thresholds);
  const updateThresholds = useSimStore((s) => s.updateThresholds);
  const resetThresholds = useSimStore((s) => s.resetThresholds);
  const fakeHour = useSimStore((s) => s.fakeHour);
  const setFakeHour = useSimStore((s) => s.setFakeHour);
  const [devOpen, setDevOpen] = useState(false);

  return (
    <div className="saas-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4" style={{ color: 'var(--accent)' }} />
          <div>
            <h3 className="text-base font-semibold" style={{ color: 'var(--text)' }}>
              E-Flow Thresholds &amp; Schedule
            </h3>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              Configure rule trigger points and sunrise/sunset theme hours
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={resetThresholds}
          className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-medium"
          style={{
            backgroundColor: 'var(--surface-muted)',
            borderColor: 'var(--border)',
            color: 'var(--muted)',
          }}
        >
          <RotateCcw className="h-3 w-3" />
          Defaults
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <NumberField
          label="Min Level (S2)"
          unit="m"
          value={thresholds.minDownstreamLevel}
          min={0.5}
          max={4.0}
          step={0.1}
          onChange={(v) => updateThresholds({ minDownstreamLevel: v })}
        />
        <NumberField
          label="Min Flow (S3)"
          unit="m³/s"
          value={thresholds.minFlowRate}
          min={4}
          max={60}
          step={1}
          onChange={(v) => updateThresholds({ minFlowRate: v })}
        />
        <NumberField
          label="Min DO (S4)"
          unit="mg/L"
          value={thresholds.minDO}
          min={2.0}
          max={10.0}
          step={0.1}
          onChange={(v) => updateThresholds({ minDO: v })}
        />
        <NumberField
          label="Res. Safe Min"
          unit="%"
          value={thresholds.reservoirSafeMin}
          min={5}
          max={60}
          step={1}
          onChange={(v) => updateThresholds({ reservoirSafeMin: v })}
        />
        <NumberField
          label="Flood Level"
          unit="m"
          value={thresholds.floodLevel}
          min={2.5}
          max={8.0}
          step={0.1}
          onChange={(v) => updateThresholds({ floodLevel: v })}
        />
        <NumberField
          label="Breeding Mult."
          unit="×"
          value={thresholds.breedingMultiplier}
          min={1.0}
          max={2.0}
          step={0.05}
          onChange={(v) => updateThresholds({ breedingMultiplier: v })}
        />
        <NumberField
          label="Sunrise Hour"
          unit="0–11h"
          value={thresholds.sunriseHour}
          min={0}
          max={11}
          step={1}
          onChange={(v) => updateThresholds({ sunriseHour: Math.round(v) })}
        />
        <NumberField
          label="Sunset Hour"
          unit="12–23h"
          value={thresholds.sunsetHour}
          min={12}
          max={23}
          step={1}
          onChange={(v) => updateThresholds({ sunsetHour: Math.round(v) })}
        />
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
        style={{ borderColor: 'var(--border)' }}
      >
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs" style={{ color: 'var(--text)' }}>
          <input
            type="checkbox"
            checked={thresholds.showOptionalSensors}
            onChange={(e) => updateThresholds({ showOptionalSensors: e.target.checked })}
            className="h-3.5 w-3.5 accent-[var(--accent)]"
          />
          Show optional sensors (S8 Encoder, S9 Rain Gauge)
        </label>

        <button
          type="button"
          onClick={() => setDevOpen((o) => !o)}
          className="inline-flex items-center gap-1 text-[11px] font-medium"
          style={{ color: 'var(--muted)' }}
        >
          <span>Dev Time Override</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${devOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {devOpen && (
        <div
          className="rounded-xl border p-3"
          style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium" style={{ color: 'var(--text)' }}>
              Test Local Hour (for Auto Time Theme):{' '}
              <strong className="tabular-nums">
                {fakeHour === null ? 'System Clock' : `${String(fakeHour).padStart(2, '0')}:00`}
              </strong>
            </span>
            {fakeHour !== null && (
              <button
                type="button"
                onClick={() => setFakeHour(null)}
                className="text-[11px] font-semibold"
                style={{ color: 'var(--accent)' }}
              >
                Use Real Clock
              </button>
            )}
          </div>
          <input
            type="range"
            min={0}
            max={23}
            step={1}
            value={fakeHour ?? new Date().getHours()}
            onChange={(e) => setFakeHour(Number(e.target.value))}
            aria-label="Simulate hour of day"
            className="mt-2 w-full accent-[var(--accent)]"
          />
        </div>
      )}
    </div>
  );
};
