import { RotateCcw } from 'lucide-react';
import { Thresholds } from '../engine/thresholds';
import { useSimStore } from '../store/useSimStore';

interface FieldMeta {
  key: Exclude<keyof Thresholds, 'showOptionalSensors'>;
  label: string;
  step: number;
  min: number;
  max: number;
}

const FIELDS: FieldMeta[] = [
  { key: 'minDownstreamLevel', label: 'S2 Min Level (m)', step: 0.05, min: 0.4, max: 2.5 },
  { key: 'minFlowRate', label: 'S3 Min Flow (m³/s)', step: 1, min: 5, max: 60 },
  { key: 'minDO', label: 'S4 Min DO (mg/L)', step: 0.1, min: 2, max: 9 },
  { key: 'breedingMultiplier', label: 'Breeding Mult', step: 0.05, min: 1.0, max: 1.8 },
  { key: 'reservoirSafeMin', label: 'S1 Safe Min (%)', step: 1, min: 10, max: 60 },
  { key: 'floodLevel', label: 'S2 Flood Level (m)', step: 0.1, min: 2.0, max: 4.5 },
  { key: 'floodRainMmH', label: 'S9 Rain Flood (mm/h)', step: 5, min: 20, max: 100 },
  { key: 'hysteresisBand', label: 'Hysteresis Band', step: 0.02, min: 0.02, max: 0.35 },
];

export function SettingsPanel() {
  const thresholds = useSimStore((s) => s.thresholds);
  const updateThresholds = useSimStore((s) => s.updateThresholds);
  const resetThresholds = useSimStore((s) => s.resetThresholds);

  return (
    <div className="flex h-44 flex-col justify-between gap-2 overflow-y-auto pr-1">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {FIELDS.map((f) => (
          <label
            key={f.key}
            className="glass-card flex flex-col gap-1 rounded-xl px-2.5 py-1.5 text-[11px]"
          >
            <span className="text-slate-400">{f.label}</span>
            <input
              type="number"
              step={f.step}
              min={f.min}
              max={f.max}
              value={thresholds[f.key]}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v)) {
                  updateThresholds({ [f.key]: v });
                }
              }}
              className="rounded-md bg-slate-950/90 border border-slate-700 px-2 py-0.5 font-mono text-xs text-teal-200 focus:border-teal-400 focus:outline-none"
            />
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={thresholds.showOptionalSensors}
            onChange={(e) => updateThresholds({ showOptionalSensors: e.target.checked })}
            className="accent-teal-400 h-3.5 w-3.5"
          />
          <span>Show Optional Sensors (S8 Gate Position Encoder &amp; S9 Rain Gauge)</span>
        </label>

        <button
          onClick={resetThresholds}
          className="flex items-center gap-1 rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1 text-slate-200 hover:border-teal-400/50"
        >
          <RotateCcw className="h-3 w-3" />
          Restore Defaults
        </button>
      </div>
    </div>
  );
}
