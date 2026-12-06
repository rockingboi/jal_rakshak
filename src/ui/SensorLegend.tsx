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

  const getStatusDot = (id: SensorId): string => {
    const fault = sim.sensorFaults[id];
    if (fault === 'OFFLINE') return 'bg-slate-400';
    if (fault === 'DRIFT') return 'bg-[#f43f5e] glow-dot-error';
    switch (id) {
      case 'S1':
        return sim.reservoirLevel <= thresholds.reservoirSafeMin
          ? 'bg-[#f43f5e]'
          : sim.reservoirLevel < thresholds.reservoirSafeMin + 12
          ? 'bg-amber-400'
          : 'bg-[#4edea3]';
      case 'S2':
        return sim.downstreamLevel < eff.minDownstreamLevel ||
          sim.downstreamLevel >= thresholds.floodLevel
          ? 'bg-[#f43f5e]'
          : sim.downstreamLevel < eff.closeDownstreamLevel
          ? 'bg-amber-400'
          : 'bg-[#4edea3]';
      case 'S3':
        return sim.flowRate < eff.minFlowRate
          ? 'bg-[#f43f5e]'
          : sim.flowRate < eff.closeFlowRate
          ? 'bg-amber-400'
          : 'bg-[#4edea3]';
      case 'S4':
        return sim.DO < eff.minDO
          ? 'bg-[#f43f5e]'
          : sim.DO < eff.closeDO
          ? 'bg-amber-400'
          : 'bg-[#4edea3]';
      case 'S5':
        return sim.temperature > 34
          ? 'bg-[#f43f5e]'
          : sim.temperature > 29.5
          ? 'bg-amber-400'
          : 'bg-[#4edea3]';
      case 'S6':
        return sim.pH < thresholds.phMin || sim.pH > thresholds.phMax
          ? 'bg-[#f43f5e]'
          : 'bg-[#4edea3]';
      case 'S7':
        return sim.turbidity > thresholds.turbidityMax
          ? 'bg-[#f43f5e]'
          : sim.turbidity > thresholds.turbidityMax * 0.7
          ? 'bg-amber-400'
          : 'bg-[#4edea3]';
      case 'S9':
        return sim.rainRateMmH >= thresholds.floodRainMmH
          ? 'bg-[#f43f5e]'
          : sim.rainRateMmH > thresholds.floodRainMmH * 0.65
          ? 'bg-amber-400'
          : 'bg-[#4edea3]';
      default:
        return 'bg-[#4edea3]';
    }
  };

  const shortChipName: Record<SensorId, string> = {
    S1: 'Res',
    S2: 'Dwn',
    S3: 'Flow',
    S4: 'DO',
    S5: 'Temp',
    S6: 'pH',
    S7: 'Turb',
    S8: 'Gate',
    S9: 'Rain',
  };

  return (
    <section className="hud-glass rounded-xl p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-medium text-[#dde2f3]">Sensor Legend</h2>
        <span className="font-mono text-[10px] tracking-wider text-[#bbcac6]">Click to focus</span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {visibleSensors.map((id) => {
          const meta = NODE_CATALOG[id];
          const selected = selectedNodeId === id;
          const fault = sim.sensorFaults[id];
          const val = sim.reportedReadings[id];

          return (
            <button
              key={id}
              type="button"
              onClick={() => selectNode(id, true)}
              onMouseEnter={() => setHoveredNode(id)}
              onMouseLeave={() => setHoveredNode(null)}
              title={`${id} ${meta.name}: ${
                fault === 'OFFLINE' ? 'OFFLINE' : `${val} ${meta.unit}`
              }`}
              className={`flex items-center justify-between gap-1 rounded px-2 py-1 font-mono text-[10px] transition-all border ${
                selected
                  ? 'bg-[#4fdbc8]/20 border-[#4fdbc8]/60 text-[#71f8e4]'
                  : 'bg-[#161c28]/85 border-[#3c4947]/60 text-[#bbcac6] hover:border-[#4fdbc8]/40 hover:text-[#dde2f3]'
              }`}
            >
              <span className="flex items-center gap-1 truncate">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: fault === 'OFFLINE' ? '#94a3b8' : meta.color }}
                />
                <span>
                  {id} {shortChipName[id]}
                </span>
              </span>
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${getStatusDot(id)}`} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
