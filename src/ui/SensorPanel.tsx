import { Activity, Droplets, Fish, Gauge, ShieldCheck } from 'lucide-react';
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
          hint: `Min ${eff.minDownstreamLevel.toFixed(2)}m | Flood ${thresholds.floodLevel}m`,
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
          hint: 'Optimal 16–29°C',
          status: sim.temperature > 34 ? 'red' : sim.temperature > 29.5 ? 'amber' : 'green',
        };
      case 'S6':
        return {
          hint: `Safe ${thresholds.phMin}–${thresholds.phMax}`,
          status:
            sim.pH < thresholds.phMin || sim.pH > thresholds.phMax
              ? 'red'
              : sim.pH < thresholds.phMin + 0.3 || sim.pH > thresholds.phMax - 0.3
              ? 'amber'
              : 'green',
        };
      case 'S7':
        return {
          hint: `Limit ${thresholds.turbidityMax} NTU`,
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
          hint: `Flood >= ${thresholds.floodRainMmH} mm/h`,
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
    <aside className="pointer-events-auto flex w-80 flex-col gap-2 overflow-y-auto pr-1">
      {/* Live Sensor Cards matching 3D IDs S1-S9 */}
      <div className="glass-panel rounded-2xl p-2.5">
        <div className="mb-1.5 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-300">
            <Activity className="h-3.5 w-3.5" />
            Live Sensor Telemetry
          </h2>
          <span className="text-[10px] font-mono text-slate-400">ESP32 Bus</span>
        </div>

        <div className="flex flex-col gap-1.5">
          {visibleSensors.map((id) => {
            const meta = NODE_CATALOG[id];
            const fault = sim.sensorFaults[id];
            const value = sim.reportedReadings[id];
            const { status, hint } = getStatusAndHint(id);
            const selected = selectedNodeId === id;

            const cardClass =
              fault === 'OFFLINE'
                ? 'border-red-500/60 bg-red-950/45 text-red-200'
                : fault === 'DRIFT'
                ? 'border-amber-400/70 bg-amber-950/35 text-amber-100'
                : status === 'red'
                ? 'border-red-500/45 bg-red-950/25 text-red-200'
                : status === 'amber'
                ? 'border-amber-400/45 bg-amber-950/20 text-amber-200'
                : 'border-emerald-500/30 bg-slate-900/65 text-slate-100';

            const dotClass =
              fault === 'OFFLINE'
                ? 'bg-slate-400'
                : fault === 'DRIFT' || status === 'red'
                ? 'bg-red-500'
                : status === 'amber'
                ? 'bg-amber-400'
                : 'bg-emerald-400';

            return (
              <button
                key={id}
                type="button"
                onClick={() => selectNode(id, true)}
                onMouseEnter={() => setHoveredNode(id)}
                onMouseLeave={() => setHoveredNode(null)}
                className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-left transition ${cardClass} ${
                  selected ? 'ring-2 ring-teal-400/60' : 'hover:border-teal-400/50'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} />
                    <span
                      className="rounded px-1 font-mono text-[9px] font-bold text-slate-950"
                      style={{ backgroundColor: fault === 'OFFLINE' ? '#94a3b8' : meta.color }}
                    >
                      {id}
                    </span>
                    <span className="text-[10px] font-semibold truncate">{meta.name}</span>
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-1 font-mono">
                    <span className="text-sm font-bold text-white">
                      {fault === 'OFFLINE'
                        ? 'OFFLINE'
                        : id === 'S2' || id === 'S6'
                        ? value.toFixed(2)
                        : value.toFixed(1)}
                    </span>
                    {fault !== 'OFFLINE' && (
                      <span className="text-[10px] text-slate-400">{meta.unit}</span>
                    )}
                    {fault === 'DRIFT' && (
                      <span className="text-[9px] font-bold text-amber-300">DRIFT</span>
                    )}
                  </div>
                  <div className="text-[9px] text-slate-400">{hint}</div>
                </div>

                <div className="h-8 w-16 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={recent}>
                      <Line
                        type="monotone"
                        dataKey={id}
                        stroke={fault === 'OFFLINE' ? '#64748b' : meta.color}
                        strokeWidth={1.6}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Permanent Sensor Legend Panel */}
      <SensorLegend />

      {/* Ecological Impact Widget */}
      <div className="glass-panel rounded-2xl p-2.5">
        <h2 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
          <Fish className="h-3.5 w-3.5" />
          Ecological Impact
        </h2>
        <div className="grid grid-cols-2 gap-1.5 text-xs">
          <div className="glass-card rounded-xl p-2">
            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <Fish className="h-3 w-3 text-teal-400" />
              Fish Health
            </div>
            <div
              className={`mt-0.5 font-mono text-sm font-bold ${
                sim.fishHealthIndex >= 70
                  ? 'text-emerald-300'
                  : sim.fishHealthIndex >= 45
                  ? 'text-amber-300'
                  : 'text-red-400'
              }`}
            >
              {sim.fishHealthIndex}%
            </div>
          </div>

          <div className="glass-card rounded-xl p-2">
            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <Gauge className="h-3 w-3 text-cyan-400" />
              E-Flow Compl.
            </div>
            <div className="mt-0.5 font-mono text-sm font-bold text-cyan-200">
              {sim.eflowCompliancePct}%
            </div>
          </div>

          <div className="glass-card rounded-xl p-2">
            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <Droplets className="h-3 w-3 text-sky-400" />
              Water Released
            </div>
            <div className="mt-0.5 font-mono text-xs font-bold text-sky-200">
              {sim.waterReleasedM3.toFixed(0)} m³
            </div>
          </div>

          <div className="glass-card rounded-xl p-2">
            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <ShieldCheck className="h-3 w-3 text-emerald-400" />
              Res. Safety
            </div>
            <div
              className={`mt-0.5 text-[11px] font-bold ${
                resSafe ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {resSafe ? 'Protected OK' : 'Low Guard!'}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
