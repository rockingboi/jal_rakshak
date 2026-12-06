import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSimStore } from '../store/useSimStore';

export const Charts: React.FC = () => {
  const history = useSimStore((s) => s.history);
  const data = history.slice(-60);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Chart 1: Level, DO, Flow */}
      <div
        className="rounded-xl border p-4"
        style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
      >
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
            Downstream Habitat Metrics (Level, DO &amp; Flow)
          </h4>
          <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
            Last {data.length} samples
          </span>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="timeLabel"
                tick={{ fill: 'var(--muted)', fontSize: 10 }}
                minTickGap={24}
              />
              <YAxis
                yAxisId="left"
                tick={{ fill: 'var(--muted)', fontSize: 10 }}
                domain={[0, 'auto']}
              />
              <YAxis
                yAxisId="flow"
                orientation="right"
                tick={{ fill: 'var(--muted)', fontSize: 10 }}
                domain={[0, 'auto']}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  borderRadius: '0.75rem',
                  color: 'var(--text)',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', color: 'var(--text)' }} />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="downstreamLevel"
                name="Level (m)"
                stroke="#0EA5A4"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="DO"
                name="DO (mg/L)"
                stroke="#16A34A"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="flow"
                type="monotone"
                dataKey="flowRate"
                name="Flow (m³/s)"
                stroke="#2563EB"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Gate Opening & Reservoir */}
      <div
        className="rounded-xl border p-4"
        style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
      >
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
            Gate Opening (%) vs Reservoir Storage (%)
          </h4>
          <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
            Control response
          </span>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="timeLabel"
                tick={{ fill: 'var(--muted)', fontSize: 10 }}
                minTickGap={24}
              />
              <YAxis
                tick={{ fill: 'var(--muted)', fontSize: 10 }}
                domain={[0, 100]}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  borderRadius: '0.75rem',
                  color: 'var(--text)',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', color: 'var(--text)' }} />
              <Line
                type="monotone"
                dataKey="gateOpening"
                name="Gate Opening (%)"
                stroke="#D97706"
                strokeWidth={2.2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="reservoirLevel"
                name="Reservoir (%)"
                stroke="#0EA5A4"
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
};
