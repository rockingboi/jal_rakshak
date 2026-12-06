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
    <div className="flex h-40 flex-col justify-between gap-2 overflow-y-auto pr-1">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {FIELDS.map((f) => (
          <label
            key={f.key}
            className="rounded-lg bg-[#161c28]/85 border border-[#3c4947]/50 px-2.5 py-1.5 flex items-center justify-between gap-2"
          >
            <span className="font-mono text-[10px] text-[#bbcac6] truncate">{f.label}</span>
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
              className="w-16 rounded bg-[#080e1a] border border-[#3c4947] px-1.5 py-0.5 font-mono text-[11px] text-[#4fdbc8] text-right tabular-nums focus:border-[#4fdbc8] focus:outline-none"
            />
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#bbcac6]">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={thresholds.showOptionalSensors}
            onChange={(e) => updateThresholds({ showOptionalSensors: e.target.checked })}
            className="h-3.5 w-3.5 rounded bg-[#080e1a] border-[#3c4947] accent-[#14b8a6]"
          />
          <span>Show Optional Sensors (S8 Gate Encoder &amp; S9 Rain Gauge)</span>
        </label>

        <button
          type="button"
          onClick={resetThresholds}
          className="flex items-center gap-1 rounded bg-[#161c28] border border-[#3c4947] px-2.5 py-1 text-[#dde2f3] hover:border-[#4fdbc8]/50"
        >
          <RotateCcw className="h-3 w-3" />
          Restore Defaults
        </button>
      </div>
    </div>
  );
}
