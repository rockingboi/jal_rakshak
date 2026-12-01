import { AlertTriangle, CheckCircle2, Cpu, Radio, X } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { NODE_CATALOG, SensorId } from '../engine/sensorCatalog';
import { useSimStore } from '../store/useSimStore';

export function SensorDetailDrawer() {
  const selectedNodeId = useSimStore((s) => s.selectedNodeId);
  const tourPhase = useSimStore((s) => s.sensorTour.tourPhase);
  const sim = useSimStore((s) => s.sim);
  const history = useSimStore((s) => s.history);
  const selectNode = useSimStore((s) => s.selectNode);
  const setSensorFault = useSimStore((s) => s.setSensorFault);
  const setCommLink = useSimStore((s) => s.setCommLink);

  if (!selectedNodeId || tourPhase !== 'idle') return null;

  const meta = NODE_CATALOG[selectedNodeId];
  const isSensor = meta.kind === 'sensor';
  const sensorId = selectedNodeId as SensorId;
  const fault = isSensor ? sim.sensorFaults[sensorId] : 'OK';
  const chartData = history.slice(-60);

  const liveReadout = isSensor
    ? fault === 'OFFLINE'
      ? 'OFFLINE'
      : `${sim.reportedReadings[sensorId]} ${meta.unit}`
    : selectedNodeId === 'HW-BATTERY'
    ? `${sim.batteryLevel.toFixed(0)} %`
    : selectedNodeId === 'HW-SOLAR'
    ? `${sim.solarInput.toFixed(1)} W`
    : selectedNodeId === 'HW-MOTOR'
    ? `${sim.gateOpening.toFixed(0)} %`
    : selectedNodeId === 'HW-LORA'
    ? sim.commLink
      ? 'Online (-64 dBm)'
      : 'LINK LOST'
    : sim.mode;

  return (
    <div className="pointer-events-auto fixed bottom-[15rem] left-1/2 z-40 w-[26rem] max-w-[92vw] -translate-x-1/2">
      <div className="glass-panel rounded-2xl border border-teal-400/50 bg-slate-950/92 p-3.5 text-xs shadow-2xl">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950"
                style={{ backgroundColor: meta.color }}
              >
                {meta.id}
              </span>
              <h3 className="text-sm font-bold text-white">{meta.name}</h3>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">{meta.measures}</p>
          </div>
          <button
            onClick={() => selectNode(null, false)}
            className="rounded-lg bg-slate-800 p-1 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-2 flex items-center justify-between rounded-xl bg-slate-900/80 px-3 py-2 border border-slate-800">
          <div>
            <div className="text-[10px] text-slate-400">Live Telemetry</div>
            <div className="font-mono text-base font-bold text-teal-300">{liveReadout}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-400">Normal Range</div>
            <div className="font-mono text-[11px] text-slate-200">{meta.normalRange}</div>
          </div>
        </div>

        {/* 60-second live chart for Sensors S1-S9 */}
        {isSensor && (
          <div className="mb-2.5 h-28 rounded-xl bg-slate-900/70 p-2 border border-slate-800">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 4, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="timeLabel" tick={{ fontSize: 8, fill: '#94a3b8' }} minTickGap={20} />
                <YAxis tick={{ fontSize: 8, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#071022',
                    borderColor: meta.color,
                    borderRadius: '0.5rem',
                    fontSize: '10px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey={sensorId}
                  stroke={fault === 'OFFLINE' ? '#64748b' : meta.color}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="mb-2 text-[11px] text-slate-300">
          <span className="font-semibold text-teal-300">Why it matters: </span>
          {meta.aquaticImportance}
        </div>
        <div className="mb-2.5 flex items-center gap-1.5 text-[10px] text-slate-400">
          <Cpu className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
          <span>{meta.wiringInterface}</span>
        </div>

        {/* Direct Fault Simulation Controls for clicked sensor */}
        {isSensor && (
          <div className="flex items-center gap-1.5 border-t border-slate-800 pt-2">
            <button
              onClick={() => setSensorFault(sensorId, 'OK')}
              className={`flex-1 flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-semibold border ${
                fault === 'OK'
                  ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              <CheckCircle2 className="h-3 w-3" /> OK
            </button>
            <button
              onClick={() => setSensorFault(sensorId, 'OFFLINE')}
              className={`flex-1 flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-semibold border ${
                fault === 'OFFLINE'
                  ? 'bg-red-500/30 border-red-400/60 text-red-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-red-400/40'
              }`}
            >
              <AlertTriangle className="h-3 w-3" /> Offline
            </button>
            <button
              onClick={() => setSensorFault(sensorId, 'DRIFT')}
              className={`flex-1 flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-semibold border ${
                fault === 'DRIFT'
                  ? 'bg-amber-500/30 border-amber-400/60 text-amber-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-400/40'
              }`}
            >
              Noisy/Drift
            </button>
          </div>
        )}

        {selectedNodeId === 'HW-LORA' && (
          <div className="flex items-center gap-2 border-t border-slate-800 pt-2">
            <button
              onClick={() => setCommLink(!sim.commLink)}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/30"
            >
              <Radio className="h-3.5 w-3.5" />
              {sim.commLink ? 'Simulate LoRa Link Loss' : 'Restore LoRa Link'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
