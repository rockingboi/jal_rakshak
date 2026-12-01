import { Cpu } from 'lucide-react';
import { NODE_CATALOG, SensorId } from '../engine/sensorCatalog';
import { getEffectiveThresholds } from '../engine/thresholds';
import { useSimStore } from '../store/useSimStore';

export function SensorHoverTooltip() {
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
        return `Min: ${eff.minDownstreamLevel.toFixed(2)}m | Flood: ${thresholds.floodLevel}m`;
      case 'S3':
        return `Min Flow: ${eff.minFlowRate.toFixed(1)} m³/s`;
      case 'S4':
        return `Min DO: ${eff.minDO.toFixed(1)} mg/L`;
      case 'S5':
        return 'Heat alert > 34°C';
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
    ? fault === 'OFFLINE'
      ? 'OFFLINE / NO DATA'
      : `${sim.reportedReadings[hoveredNodeId as SensorId]} ${meta.unit}`
    : meta.normalRange;

  return (
    <div className="pointer-events-none fixed left-1/2 top-[4.4rem] z-40 w-full max-w-md -translate-x-1/2 px-3">
      <div className="glass-panel rounded-xl border border-teal-400/50 bg-slate-950/92 p-3 text-xs shadow-2xl">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2">
            <span
              className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950"
              style={{ backgroundColor: meta.color }}
            >
              {meta.id}
            </span>
            <span className="font-bold text-white">{meta.name}</span>
          </div>
          <span className="font-mono text-xs font-bold text-teal-300">{liveValue}</span>
        </div>

        <div className="space-y-1 text-[11px] text-slate-300">
          <div>
            <span className="font-semibold text-slate-400">Measures: </span>
            {meta.measures}
          </div>
          <div>
            <span className="font-semibold text-teal-300">Aquatic Role: </span>
            {meta.aquaticImportance}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] text-slate-400">
            <div>
              <span className="font-semibold text-slate-300">Normal:</span> {meta.normalRange}
            </div>
            <div>
              <span className="font-semibold text-slate-300">Threshold:</span> {activeThreshold}
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-slate-800 pt-1 text-[10px] text-slate-400">
            <span className="flex items-center gap-1 truncate">
              <Cpu className="h-3 w-3 text-cyan-400 shrink-0" />
              {meta.wiringInterface}
            </span>
            <span className="font-mono shrink-0 ml-2">
              {new Date(sim.lastUpdatedWallMs).toLocaleTimeString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
