import React from 'react';
import { Cpu } from 'lucide-react';
import { NODE_CATALOG, SensorId } from '../engine/sensorCatalog';
import { getEffectiveThresholds } from '../engine/thresholds';
import { useSimStore } from '../store/useSimStore';

export const SensorHoverTooltip: React.FC = () => {
  const hoveredNodeId = useSimStore((s) => s.hoveredNodeId);
  const sim = useSimStore((s) => s.sim);
  const thresholds = useSimStore((s) => s.thresholds);

  if (!hoveredNodeId) return null;

  const meta = NODE_CATALOG[hoveredNodeId];
  const eff = getEffectiveThresholds(thresholds, sim.season);

  const activeThreshold = (() => {
    switch (hoveredNodeId) {
      case 'S1':
        return `Safe Min: ${thresholds.reservoirSafeMin}%`;
      case 'S2':
        return `Min: ${eff.minDownstreamLevel.toFixed(2)} m · Flood: ${thresholds.floodLevel} m`;
      case 'S3':
        return `Min Flow: ${eff.minFlowRate.toFixed(1)} m³/s`;
      case 'S4':
        return `Min DO: ${eff.minDO.toFixed(1)} mg/L`;
      case 'S5':
        return 'Heat alert > 34 °C';
      case 'S6':
        return `Safe pH: ${thresholds.phMin} – ${thresholds.phMax}`;
      case 'S7':
        return `Max Turbidity: ${thresholds.turbidityMax} NTU`;
      case 'S9':
        return `Flood Rain: ${thresholds.floodRainMmH} mm/h`;
      default:
        return meta.normalRange;
    }
  })();

  const isSensor = meta.kind === 'sensor';
  const fault = isSensor ? sim.sensorFaults[hoveredNodeId as SensorId] : 'OK';
  const liveValue = isSensor
    ? fault === 'OFFLINE' || !sim.commLink
      ? 'OFFLINE / NO DATA'
      : `${sim.reportedReadings[hoveredNodeId as SensorId]} ${meta.unit}`
    : meta.normalRange;

  return (
    <div className="pointer-events-none absolute left-1/2 top-3 z-30 w-full max-w-md -translate-x-1/2 px-3">
      <div
        className="rounded-2xl border p-3.5 text-xs shadow-xl"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--accent)',
          color: 'var(--text)',
        }}
      >
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950 shrink-0"
              style={{ backgroundColor: meta.color }}
            >
              {meta.id}
            </span>
            <span className="truncate font-semibold" style={{ color: 'var(--text)' }}>
              {meta.name}
            </span>
          </div>
          <span
            className="shrink-0 font-mono text-xs font-bold tabular-nums"
            style={{
              color:
                fault === 'OFFLINE' || !sim.commLink ? 'var(--status-critical)' : 'var(--accent)',
            }}
          >
            {liveValue}
          </span>
        </div>

        <div className="space-y-1 text-[11px]" style={{ color: 'var(--muted)' }}>
          <div>
            <strong style={{ color: 'var(--text)' }}>Measures: </strong>
            {meta.measures}
          </div>
          <div>
            <strong style={{ color: 'var(--accent)' }}>Aquatic role: </strong>
            {meta.aquaticImportance}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1 text-[10px]">
            <div>
              <strong style={{ color: 'var(--text)' }}>Normal:</strong> {meta.normalRange}
            </div>
            <div>
              <strong style={{ color: 'var(--text)' }}>Threshold:</strong> {activeThreshold}
            </div>
          </div>
          <div
            className="flex items-center justify-between border-t pt-1 text-[10px]"
            style={{ borderColor: 'var(--border)' }}
          >
            <span className="flex items-center gap-1 truncate">
              <Cpu className="h-3 w-3 shrink-0" style={{ color: 'var(--accent)' }} />
              {meta.wiringInterface}
            </span>
            <span className="ml-2 shrink-0 tabular-nums">
              {new Date(sim.lastUpdatedWallMs).toLocaleTimeString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
