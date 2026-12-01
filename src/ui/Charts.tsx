import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getEffectiveThresholds } from '../engine/thresholds';
import { useSimStore } from '../store/useSimStore';

export function Charts() {
  const history = useSimStore((s) => s.history);
  const thresholds = useSimStore((s) => s.thresholds);
  const season = useSimStore((s) => s.sim.season);
  const eff = getEffectiveThresholds(thresholds, season);

  const data = history.slice(-60);

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 h-44">
      {/* Chart 1: Level, DO, Flow */}
      <div className="glass-card rounded-xl p-2 flex flex-col">
        <div className="mb-1 flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold text-slate-200">
            River Level (m), DO (mg/L) &amp; Flow (m³/s)
          </span>
          <span className="text-[10px] font-mono text-teal-300">
            Min DO: {eff.minDO.toFixed(1)} | Min Lvl: {eff.minDownstreamLevel.toFixed(2)}m
          </span>
        </div>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="timeLabel" tick={{ fontSize: 9, fill: '#94a3b8' }} minTickGap={24} />
              <YAxis yAxisId="left" tick={{ fontSize: 9, fill: '#94a3b8' }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9, fill: '#94a3b8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#071022',
                  borderColor: 'rgba(45,212,191,0.35)',
                  borderRadius: '0.5rem',
                  fontSize: '11px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <ReferenceLine
                yAxisId="left"
                y={eff.minDO}
                stroke="#34d399"
                strokeDasharray="4 4"
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="downstreamLevel"
                name="Level (m)"
                stroke="#38bdf8"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="DO"
                name="DO (mg/L)"
                stroke="#34d399"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="flowRate"
                name="Flow (m³/s)"
                stroke="#2dd4bf"
                strokeWidth={1.6}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Gate Opening % vs Reservoir Level % */}
      <div className="glass-card rounded-xl p-2 flex flex-col">
        <div className="mb-1 flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold text-slate-200">
            Gate Opening (%) vs Reservoir Storage (%)
          </span>
          <span className="text-[10px] font-mono text-amber-300">
            Safe Min: {thresholds.reservoirSafeMin}%
          </span>
        </div>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="timeLabel" tick={{ fontSize: 9, fill: '#94a3b8' }} minTickGap={24} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: '#94a3b8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#071022',
                  borderColor: 'rgba(45,212,191,0.35)',
                  borderRadius: '0.5rem',
                  fontSize: '11px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <ReferenceLine
                y={thresholds.reservoirSafeMin}
                stroke="#f59e0b"
                strokeDasharray="4 4"
              />
              <Line
                type="monotone"
                dataKey="gateOpening"
                name="Gate Open (%)"
                stroke="#fbbf24"
                strokeWidth={2.2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="reservoirLevel"
                name="Reservoir (%)"
                stroke="#60a5fa"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
