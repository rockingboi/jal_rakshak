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
  const sim = useSimStore((s) => s.sim);
  const eff = getEffectiveThresholds(thresholds, season);

  const data = history.slice(-60);

  return (
    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 h-40">
      {/* Chart 1: Flow (m3/s) & Level (m) */}
      <div className="rounded-lg bg-[#161c28]/80 border border-[#3c4947]/45 p-2 flex flex-col">
        <div className="mb-1 flex items-center justify-between px-1">
          <span className="font-mono text-[11px] font-medium text-[#dde2f3]">
            Flow (m³/s) &amp; Level (m)
          </span>
          <span className="font-mono text-[10px] text-[#4fdbc8] tabular-nums">
            {sim.flowRate.toFixed(1)} m³/s | {sim.downstreamLevel.toFixed(2)} m
          </span>
        </div>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(60,73,71,0.35)" />
              <XAxis dataKey="timeLabel" tick={{ fontSize: 9, fill: '#bbcac6' }} minTickGap={24} />
              <YAxis yAxisId="left" tick={{ fontSize: 9, fill: '#bbcac6' }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9, fill: '#bbcac6' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#080e1a',
                  borderColor: 'rgba(79,219,200,0.35)',
                  borderRadius: '0.5rem',
                  fontSize: '11px',
                  fontFamily: 'JetBrains Mono',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'JetBrains Mono' }} />
              <ReferenceLine
                yAxisId="left"
                y={eff.minDownstreamLevel}
                stroke="#7bd0ff"
                strokeDasharray="4 4"
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="downstreamLevel"
                name="Level (m)"
                stroke="#7bd0ff"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="flowRate"
                name="Flow (m³/s)"
                stroke="#4fdbc8"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: DO (mg/L), Temp (°C) & Gate (%) */}
      <div className="rounded-lg bg-[#161c28]/80 border border-[#3c4947]/45 p-2 flex flex-col">
        <div className="mb-1 flex items-center justify-between px-1">
          <span className="font-mono text-[11px] font-medium text-[#dde2f3]">
            DO (mg/L) &amp; Gate (%)
          </span>
          <span className="font-mono text-[10px] text-[#4edea3] tabular-nums">
            {sim.DO.toFixed(1)} mg/L | Gate {sim.gateOpening.toFixed(0)}%
          </span>
        </div>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(60,73,71,0.35)" />
              <XAxis dataKey="timeLabel" tick={{ fontSize: 9, fill: '#bbcac6' }} minTickGap={24} />
              <YAxis yAxisId="left" tick={{ fontSize: 9, fill: '#bbcac6' }} />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 100]}
                tick={{ fontSize: 9, fill: '#bbcac6' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#080e1a',
                  borderColor: 'rgba(79,219,200,0.35)',
                  borderRadius: '0.5rem',
                  fontSize: '11px',
                  fontFamily: 'JetBrains Mono',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'JetBrains Mono' }} />
              <ReferenceLine
                yAxisId="left"
                y={eff.minDO}
                stroke="#4edea3"
                strokeDasharray="4 4"
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="DO"
                name="DO (mg/L)"
                stroke="#4edea3"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="gateOpening"
                name="Gate (%)"
                stroke="#fbbf24"
                strokeWidth={1.8}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="reservoirLevel"
                name="Reservoir (%)"
                stroke="#7bd0ff"
                strokeWidth={1.5}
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
