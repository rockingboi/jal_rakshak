import React from 'react';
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

export const SensorDetailDrawer: React.FC = () => {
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
    ? fault === 'OFFLINE' || !sim.commLink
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
    <div className="pointer-events-auto absolute bottom-3 right-3 z-30 w-[23rem] max-w-[calc(100%-1.5rem)]">
      <div
        className="rounded-2xl border p-4 text-xs shadow-2xl"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
          color: 'var(--text)',
        }}
      >
        <div className="mb-2 flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950"
                style={{ backgroundColor: meta.color }}
              >
                {meta.id}
              </span>
              <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                {meta.name}
              </h3>
            </div>
            <p className="mt-0.5 text-[11px]" style={{ color: 'var(--muted)' }}>
              {meta.measures}
            </p>
          </div>
          <button
            type="button"
            onClick={() => selectNode(null, false)}
            aria-label="Close detail drawer"
            className="rounded-lg border p-1"
            style={{
              backgroundColor: 'var(--surface-muted)',
              borderColor: 'var(--border)',
              color: 'var(--muted)',
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          className="mb-2 flex items-center justify-between rounded-xl border px-3 py-2"
          style={{
            backgroundColor: 'var(--surface-muted)',
            borderColor: 'var(--border)',
          }}
        >
          <div>
            <div className="text-[10px]" style={{ color: 'var(--muted)' }}>
              Live Telemetry
            </div>
            <div
              className="font-mono text-base font-bold tabular-nums"
              style={{
                color:
                  fault === 'OFFLINE' || !sim.commLink
                    ? 'var(--status-critical)'
                    : 'var(--accent)',
              }}
            >
              {liveReadout}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px]" style={{ color: 'var(--muted)' }}>
              Normal Range
            </div>
            <div className="font-mono text-[11px]" style={{ color: 'var(--text)' }}>
              {meta.normalRange}
            </div>
          </div>
        </div>

        {isSensor && (
          <div
            className="mb-2.5 h-28 rounded-xl border p-2"
            style={{
              backgroundColor: 'var(--surface-muted)',
              borderColor: 'var(--border)',
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 4, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fontSize: 8, fill: 'var(--muted)' }}
                  minTickGap={20}
                />
                <YAxis tick={{ fontSize: 8, fill: 'var(--muted)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    borderRadius: '0.5rem',
                    color: 'var(--text)',
                    fontSize: '11px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey={sensorId}
                  stroke={fault === 'OFFLINE' ? '#64748B' : meta.color}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="mb-2 text-[11px]" style={{ color: 'var(--muted)' }}>
          <strong style={{ color: 'var(--accent)' }}>Why it matters: </strong>
          {meta.aquaticImportance}
        </div>
        <div
          className="mb-2.5 flex items-center gap-1.5 text-[10px]"
          style={{ color: 'var(--muted)' }}
        >
          <Cpu className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
          <span>{meta.wiringInterface}</span>
        </div>

        {isSensor && (
          <div
            className="flex items-center gap-1.5 border-t pt-2"
            style={{ borderColor: 'var(--border)' }}
          >
            <button
              type="button"
              onClick={() => setSensorFault(sensorId, 'OK')}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border py-1 text-[11px] font-semibold"
              style={{
                backgroundColor:
                  fault === 'OK' ? 'var(--status-normal-soft)' : 'var(--surface-muted)',
                borderColor: fault === 'OK' ? 'var(--status-normal)' : 'var(--border)',
                color: fault === 'OK' ? 'var(--status-normal)' : 'var(--text)',
              }}
            >
              <CheckCircle2 className="h-3 w-3" /> OK
            </button>
            <button
              type="button"
              onClick={() => setSensorFault(sensorId, 'OFFLINE')}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border py-1 text-[11px] font-semibold"
              style={{
                backgroundColor:
                  fault === 'OFFLINE' ? 'var(--status-critical-soft)' : 'var(--surface-muted)',
                borderColor: fault === 'OFFLINE' ? 'var(--status-critical)' : 'var(--border)',
                color: fault === 'OFFLINE' ? 'var(--status-critical)' : 'var(--text)',
              }}
            >
              <AlertTriangle className="h-3 w-3" /> Offline
            </button>
            <button
              type="button"
              onClick={() => setSensorFault(sensorId, 'DRIFT')}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border py-1 text-[11px] font-semibold"
              style={{
                backgroundColor:
                  fault === 'DRIFT' ? 'var(--status-warning-soft)' : 'var(--surface-muted)',
                borderColor: fault === 'DRIFT' ? 'var(--status-warning)' : 'var(--border)',
                color: fault === 'DRIFT' ? 'var(--status-warning)' : 'var(--text)',
              }}
            >
              Noisy/Drift
            </button>
          </div>
        )}

        {selectedNodeId === 'HW-LORA' && (
          <div className="flex items-center gap-2 border-t pt-2" style={{ borderColor: 'var(--border)' }}>
            <button
              type="button"
              onClick={() => setCommLink(!sim.commLink)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent)',
                color: 'var(--accent)',
              }}
            >
              <Radio className="h-3.5 w-3.5" />
              {sim.commLink ? 'Simulate LoRa Link Loss' : 'Restore LoRa Link'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
