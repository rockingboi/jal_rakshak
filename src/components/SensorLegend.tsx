import React from 'react';
import { NODE_CATALOG, SENSOR_IDS, SensorId } from '../engine/sensorCatalog';
import { getEffectiveThresholds } from '../engine/thresholds';
import { useSimStore } from '../store/useSimStore';

export const SensorLegend: React.FC = () => {
  const sim = useSimStore((s) => s.sim);
  const thresholds = useSimStore((s) => s.thresholds);
  const selectedNodeId = useSimStore((s) => s.selectedNodeId);
  const selectNode = useSimStore((s) => s.selectNode);
  const setHoveredNode = useSimStore((s) => s.setHoveredNode);

  const eff = getEffectiveThresholds(thresholds, sim.season);
  const visibleSensors = SENSOR_IDS.filter(
    (id) => thresholds.showOptionalSensors || !NODE_CATALOG[id].optional
  );

  const getDotColor = (id: SensorId): string => {
    const fault = sim.sensorFaults[id];
    if (fault === 'OFFLINE' || !sim.commLink) return 'var(--status-offline)';
    if (fault === 'DRIFT') return 'var(--status-warning)';
    switch (id) {
      case 'S1':
        return sim.reservoirLevel <= thresholds.reservoirSafeMin
          ? 'var(--status-critical)'
          : sim.reservoirLevel < thresholds.reservoirSafeMin + 12
            ? 'var(--status-warning)'
            : 'var(--status-normal)';
      case 'S2':
        return sim.downstreamLevel < eff.minDownstreamLevel ||
          sim.downstreamLevel >= thresholds.floodLevel
          ? 'var(--status-critical)'
          : sim.downstreamLevel < eff.closeDownstreamLevel
            ? 'var(--status-warning)'
            : 'var(--status-normal)';
      case 'S3':
        return sim.flowRate < eff.minFlowRate
          ? 'var(--status-critical)'
          : sim.flowRate < eff.closeFlowRate
            ? 'var(--status-warning)'
            : 'var(--status-normal)';
      case 'S4':
        return sim.DO < eff.minDO
          ? 'var(--status-critical)'
          : sim.DO < eff.closeDO
            ? 'var(--status-warning)'
            : 'var(--status-normal)';
      case 'S5':
        return sim.temperature > 34
          ? 'var(--status-critical)'
          : sim.temperature > 29.5
            ? 'var(--status-warning)'
            : 'var(--status-normal)';
      case 'S6':
        return sim.pH < thresholds.phMin || sim.pH > thresholds.phMax
          ? 'var(--status-critical)'
          : 'var(--status-normal)';
      case 'S7':
        return sim.turbidity > thresholds.turbidityMax
          ? 'var(--status-critical)'
          : sim.turbidity > thresholds.turbidityMax * 0.7
            ? 'var(--status-warning)'
            : 'var(--status-normal)';
      case 'S9':
        return sim.rainRateMmH >= thresholds.floodRainMmH
          ? 'var(--status-critical)'
          : sim.rainRateMmH > thresholds.floodRainMmH * 0.65
            ? 'var(--status-warning)'
            : 'var(--status-normal)';
      default:
        return 'var(--status-normal)';
    }
  };

  return (
    <aside
      aria-label="3D sensor legend"
      className="pointer-events-auto hidden w-56 flex-col gap-2 rounded-2xl border p-3 shadow-lg backdrop-blur-md md:flex"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
          Sensor Legend
        </span>
        <span className="text-[10px]" style={{ color: 'var(--muted)' }}>
          Click to fly
        </span>
      </div>

      <div className="space-y-1">
        {visibleSensors.map((id) => {
          const meta = NODE_CATALOG[id];
          const isSelected = selectedNodeId === id;
          const fault = sim.sensorFaults[id];
          const isOffline = fault === 'OFFLINE' || !sim.commLink;
          const valText = isOffline
            ? 'OFFLINE'
            : `${
                id === 'S2' || id === 'S6'
                  ? sim.reportedReadings[id].toFixed(2)
                  : sim.reportedReadings[id].toFixed(1)
              } ${meta.unit}`;

          return (
            <button
              key={id}
              type="button"
              onClick={() => selectNode(id, true)}
              onMouseEnter={() => setHoveredNode(id)}
              onMouseLeave={() => setHoveredNode(null)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[11px] transition-colors"
              style={{
                backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--surface-muted)',
                borderColor: isSelected ? 'var(--accent)' : 'var(--border)',
                color: 'var(--text)',
              }}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: getDotColor(id) }}
                />
                <span className="font-bold tabular-nums">{id}</span>
                <span className="truncate" style={{ color: 'var(--muted)' }}>
                  {meta.shortName}
                </span>
              </span>
              <span
                className="shrink-0 font-mono text-[10px] font-semibold tabular-nums"
                style={{
                  color: isOffline ? 'var(--status-critical)' : 'var(--text)',
                }}
              >
                {valText}
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
};
