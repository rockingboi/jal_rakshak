import { Crosshair } from 'lucide-react';
import { NODE_CATALOG, SENSOR_IDS, SensorId } from '../engine/sensorCatalog';
import { getEffectiveThresholds } from '../engine/thresholds';
import { useSimStore } from '../store/useSimStore';

export function SensorLegend() {
  const sim = useSimStore((s) => s.sim);
  const thresholds = useSimStore((s) => s.thresholds);
  const selectedNodeId = useSimStore((s) => s.selectedNodeId);
  const selectNode = useSimStore((s) => s.selectNode);
  const setHoveredNode = useSimStore((s) => s.setHoveredNode);

  const eff = getEffectiveThresholds(thresholds, sim.season);

  const visibleSensors = SENSOR_IDS.filter(
    (id) => thresholds.showOptionalSensors || !NODE_CATALOG[id].optional
  );

  const getValueAndStatus = (id: SensorId): { text: string; dot: string } => {
    const fault = sim.sensorFaults[id];
    const v = sim.reportedReadings[id];
    if (fault === 'OFFLINE') return { text: 'OFFLINE', dot: 'bg-slate-400' };
    if (fault === 'DRIFT') return { text: `${v.toFixed(1)} (DRIFT)`, dot: 'bg-red-500 animate-ping' };

    switch (id) {
      case 'S1':
        return {
          text: `${v.toFixed(1)}%`,
          dot:
            sim.reservoirLevel <= thresholds.reservoirSafeMin
              ? 'bg-red-500'
              : sim.reservoirLevel < thresholds.reservoirSafeMin + 12
              ? 'bg-amber-400'
              : 'bg-emerald-400',
        };
      case 'S2':
        return {
          text: `${v.toFixed(2)}m`,
          dot:
            sim.downstreamLevel < eff.minDownstreamLevel || sim.downstreamLevel >= thresholds.floodLevel
              ? 'bg-red-500'
              : sim.downstreamLevel < eff.closeDownstreamLevel
              ? 'bg-amber-400'
              : 'bg-emerald-400',
        };
      case 'S3':
        return {
          text: `${v.toFixed(1)} m³/s`,
          dot:
            sim.flowRate < eff.minFlowRate
              ? 'bg-red-500'
              : sim.flowRate < eff.closeFlowRate
              ? 'bg-amber-400'
              : 'bg-emerald-400',
        };
      case 'S4':
        return {
          text: `${v.toFixed(1)} mg/L`,
          dot:
            sim.DO < eff.minDO ? 'bg-red-500' : sim.DO < eff.closeDO ? 'bg-amber-400' : 'bg-emerald-400',
        };
      case 'S5':
        return {
          text: `${v.toFixed(1)}°C`,
          dot: sim.temperature > 34 ? 'bg-red-500' : sim.temperature > 29.5 ? 'bg-amber-400' : 'bg-emerald-400',
        };
      case 'S6':
        return {
          text: `${v.toFixed(2)}`,
          dot:
            sim.pH < thresholds.phMin || sim.pH > thresholds.phMax
              ? 'bg-red-500'
              : 'bg-emerald-400',
        };
      case 'S7':
        return {
          text: `${v.toFixed(0)} NTU`,
          dot:
            sim.turbidity > thresholds.turbidityMax
              ? 'bg-red-500'
              : sim.turbidity > thresholds.turbidityMax * 0.7
              ? 'bg-amber-400'
              : 'bg-emerald-400',
        };
      case 'S8':
        return { text: `${v.toFixed(0)}%`, dot: 'bg-emerald-400' };
      case 'S9':
        return {
          text: `${v.toFixed(0)} mm/h`,
          dot:
            sim.rainRateMmH >= thresholds.floodRainMmH
              ? 'bg-red-500'
              : sim.rainRateMmH > thresholds.floodRainMmH * 0.65
              ? 'bg-amber-400'
              : 'bg-emerald-400',
        };
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-2.5">
      <div className="mb-1.5 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-300">
          <Crosshair className="h-3.5 w-3.5" />
          Sensor Legend
        </h2>
        <span className="text-[9px] text-slate-400">Click to focus 3D</span>
      </div>

      <div className="flex flex-col gap-1">
        {visibleSensors.map((id) => {
          const meta = NODE_CATALOG[id];
          const { text, dot } = getValueAndStatus(id);
          const selected = selectedNodeId === id;

          return (
            <button
              key={id}
              type="button"
              onClick={() => selectNode(id, true)}
              onMouseEnter={() => setHoveredNode(id)}
              onMouseLeave={() => setHoveredNode(null)}
              className={`flex items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-left text-[10px] transition ${
                selected
                  ? 'bg-teal-500/25 border border-teal-400/60 text-white'
                  : 'bg-slate-900/55 border border-slate-800/80 text-slate-200 hover:border-teal-400/40'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: meta.color }}
                />
                <span className="font-mono font-bold text-slate-300">{id}</span>
                <span className="truncate">{meta.shortName}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 font-mono">
                <span className="text-[10px] text-slate-100">{text}</span>
                <span className={`h-2 w-2 rounded-full ${dot}`} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
