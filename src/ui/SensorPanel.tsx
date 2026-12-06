import { Line, LineChart, ResponsiveContainer } from 'recharts';
import { NODE_CATALOG, SENSOR_IDS, SensorId } from '../engine/sensorCatalog';
import { getEffectiveThresholds } from '../engine/thresholds';
import { useSimStore } from '../store/useSimStore';
import { SensorLegend } from './SensorLegend';

type StatusColor = 'green' | 'amber' | 'red';

export function SensorPanel() {
  const sim = useSimStore((s) => s.sim);
  const thresholds = useSimStore((s) => s.thresholds);
  const history = useSimStore((s) => s.history);
  const selectedNodeId = useSimStore((s) => s.selectedNodeId);
  const selectNode = useSimStore((s) => s.selectNode);
  const setHoveredNode = useSimStore((s) => s.setHoveredNode);

  const eff = getEffectiveThresholds(thresholds, sim.season);
  const recent = history.slice(-24);

  const visibleSensors = SENSOR_IDS.filter(
    (id) => thresholds.showOptionalSensors || !NODE_CATALOG[id].optional
  );
  const onlineCount = visibleSensors.filter((id) => sim.sensorFaults[id] === 'OK').length;

  const getStatusAndHint = (id: SensorId): { status: StatusColor; hint: string } => {
    switch (id) {
      case 'S1':
        return {
          hint: `Safe min ${thresholds.reservoirSafeMin}%`,
          status:
            sim.reservoirLevel <= thresholds.reservoirSafeMin
              ? 'red'
              : sim.reservoirLevel < thresholds.reservoirSafeMin + 12
              ? 'amber'
              : 'green',
        };
      case 'S2':
        return {
          hint: `Min ${eff.minDownstreamLevel.toFixed(2)} m`,
          status:
            sim.downstreamLevel >= thresholds.floodLevel ||
            sim.downstreamLevel < eff.minDownstreamLevel
              ? 'red'
              : sim.downstreamLevel < eff.closeDownstreamLevel
              ? 'amber'
              : 'green',
        };
      case 'S3':
        return {
          hint: `Min ${eff.minFlowRate.toFixed(1)} m³/s`,
          status:
            sim.flowRate < eff.minFlowRate
              ? 'red'
              : sim.flowRate < eff.closeFlowRate
              ? 'amber'
              : 'green',
        };
      case 'S4':
        return {
          hint: `Min ${eff.minDO.toFixed(1)} mg/L`,
          status: sim.DO < eff.minDO ? 'red' : sim.DO < eff.closeDO ? 'amber' : 'green',
        };
      case 'S5':
        return {
          hint: 'Opt 16–29 °C',
          status: sim.temperature > 34 ? 'red' : sim.temperature > 29.5 ? 'amber' : 'green',
        };
      case 'S6':
        return {
          hint: `Range ${thresholds.phMin}–${thresholds.phMax}`,
          status:
            sim.pH < thresholds.phMin || sim.pH > thresholds.phMax
              ? 'red'
              : sim.pH < thresholds.phMin + 0.3 || sim.pH > thresholds.phMax - 0.3
              ? 'amber'
              : 'green',
        };
      case 'S7':
        return {
          hint: `Max ${thresholds.turbidityMax} NTU`,
          status:
            sim.turbidity > thresholds.turbidityMax
              ? 'red'
              : sim.turbidity > thresholds.turbidityMax * 0.7
              ? 'amber'
              : 'green',
        };
      case 'S8':
        return {
          hint: `Target ${sim.targetGateOpening.toFixed(0)}%`,
          status: 'green',
        };
      case 'S9':
        return {
          hint: `Flood > ${thresholds.floodRainMmH} mm/h`,
          status:
            sim.rainRateMmH >= thresholds.floodRainMmH
              ? 'red'
              : sim.rainRateMmH > thresholds.floodRainMmH * 0.65
              ? 'amber'
              : 'green',
        };
    }
  };

  const resSafe = sim.reservoirLevel > thresholds.reservoirSafeMin;

  return (
    <aside className="pointer-events-auto flex w-[312px] shrink-0 flex-col gap-2.5 overflow-y-auto pr-0.5">
      {/* Live Sensor Array (S1-S9) */}
      <section className="hud-glass rounded-xl p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-medium text-[#dde2f3]">
            Live Sensor Array
          </h2>
          <span
            className={`rounded border px-2 py-0.5 font-mono text-[10px] font-medium ${
              onlineCount === visibleSensors.length
                ? 'bg-[#4edea3]/15 border-[#4edea3]/30 text-[#4edea3]'
                : 'bg-[#f43f5e]/20 border-[#f43f5e]/50 text-[#ffb4ab]'
            }`}
          >
            {onlineCount}/{visibleSensors.length} ONLINE
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          {visibleSensors.map((id) => {
            const meta = NODE_CATALOG[id];
            const fault = sim.sensorFaults[id];
            const value = sim.reportedReadings[id];
            const { status, hint } = getStatusAndHint(id);
            const selected = selectedNodeId === id;

            const accentColor =
              fault === 'OFFLINE'
                ? '#f43f5e'
                : fault === 'DRIFT'
                ? '#f59e0b'
                : status === 'red'
                ? '#f43f5e'
                : status === 'amber'
                ? '#f59e0b'
                : meta.color;

            const dotClass =
              fault === 'OFFLINE'
                ? 'bg-slate-400'
                : fault === 'DRIFT' || status === 'red'
                ? 'bg-[#f43f5e] glow-dot-error'
                : status === 'amber'
                ? 'bg-amber-400 glow-dot-amber'
                : 'bg-[#4edea3] glow-dot-tertiary';

            return (
              <button
                key={id}
                type="button"
                onClick={() => selectNode(id, true)}
                onMouseEnter={() => setHoveredNode(id)}
                onMouseLeave={() => setHoveredNode(null)}
                className={`relative flex items-center justify-between overflow-hidden rounded-lg border px-2 py-1.5 text-left transition-all ${
                  fault === 'OFFLINE'
                    ? 'bg-rose-950/35 border-[#f43f5e]/50'
                    : fault === 'DRIFT'
                    ? 'bg-amber-950/25 border-amber-400/50'
                    : selected
                    ? 'bg-[#1a2438]/90 border-[#4fdbc8]/60 ring-1 ring-[#4fdbc8]/40'
                    : 'bg-[#161c28]/80 border-[#3c4947]/45 hover:border-[#4fdbc8]/45'
                }`}
              >
                {/* Stitch signature left vertical color accent bar */}
                <span
                  className="absolute bottom-0 left-0 top-0 w-1"
                  style={{ backgroundColor: accentColor }}
                />

                <div className="min-w-0 pl-1.5 pr-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                      style={{
                        backgroundColor: `${accentColor}22`,
                        color: accentColor,
                      }}
                    >
                      {id}
                    </span>
                    <span className="text-[11px] font-medium text-[#dde2f3] truncate">
                      {meta.shortName}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-[#bbcac6]/75">
                    {fault === 'OFFLINE' ? 'NO TELEMETRY' : hint}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="h-6 w-11">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={recent}>
                        <Line
                          type="monotone"
                          dataKey={id}
                          stroke={fault === 'OFFLINE' ? '#64748b' : accentColor}
                          strokeWidth={1.6}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="min-w-[54px] text-right font-mono tabular-nums">
                    {fault === 'OFFLINE' ? (
                      <span className="text-[10px] font-bold text-[#ffb4ab]">OFFLINE</span>
                    ) : (
                      <div className="text-sm font-semibold text-[#dde2f3] leading-none">
                        {id === 'S2' || id === 'S6' ? value.toFixed(2) : value.toFixed(1)}
                        {meta.unit && (
                          <span className="ml-0.5 text-[10px] font-normal text-[#bbcac6]">
                            {meta.unit}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Ecological Impact 2x2 KPI Bento */}
      <section className="hud-glass rounded-xl p-3 flex flex-col gap-2">
        <h2 className="font-display text-sm font-medium text-[#dde2f3]">Ecological Impact</h2>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-[#161c28]/85 border border-[#3c4947]/45 p-2.5">
            <span className="font-mono text-[10px] text-[#bbcac6]">Fish Health Index</span>
            <div
              className={`mt-0.5 font-mono text-xl font-semibold tabular-nums ${
                sim.fishHealthIndex >= 70
                  ? 'text-[#4edea3]'
                  : sim.fishHealthIndex >= 45
                  ? 'text-amber-300'
                  : 'text-[#ffb4ab]'
              }`}
            >
              {sim.fishHealthIndex}%
            </div>
          </div>

          <div className="rounded-lg bg-[#161c28]/85 border border-[#3c4947]/45 p-2.5">
            <span className="font-mono text-[10px] text-[#bbcac6]">E-Flow Compliance</span>
            <div className="mt-0.5 font-mono text-xl font-semibold text-[#4fdbc8] tabular-nums">
              {sim.eflowCompliancePct}%
            </div>
          </div>

          <div className="rounded-lg bg-[#161c28]/85 border border-[#3c4947]/45 p-2.5">
            <span className="font-mono text-[10px] text-[#bbcac6]">Water Released</span>
            <div className="mt-1 font-mono text-sm font-semibold text-[#7bd0ff] tabular-nums">
              {sim.waterReleasedM3.toFixed(0)}{' '}
              <span className="text-[10px] font-normal text-[#bbcac6]">m³</span>
            </div>
          </div>

          <div className="rounded-lg bg-[#161c28]/85 border border-[#3c4947]/45 p-2.5">
            <span className="font-mono text-[10px] text-[#bbcac6]">Safety Guard</span>
            <div
              className={`mt-1 inline-flex items-center gap-1.5 rounded border px-1.5 py-0.5 ${
                resSafe
                  ? 'bg-[#4edea3]/15 border-[#4edea3]/30'
                  : 'bg-amber-500/20 border-amber-400/50'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  resSafe ? 'bg-[#4edea3] glow-dot-tertiary' : 'bg-amber-400 glow-dot-amber'
                }`}
              />
              <span
                className={`font-mono text-[10px] font-semibold ${
                  resSafe ? 'text-[#4edea3]' : 'text-amber-300'
                }`}
              >
                {resSafe ? 'NOMINAL' : 'GUARDED'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Sensor Legend Chip Grid */}
      <SensorLegend />
    </aside>
  );
}
