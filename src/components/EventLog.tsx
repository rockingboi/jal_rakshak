import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { useSimStore } from '../store/useSimStore';

const CATEGORIES = ['ALL', 'GATE', 'ALERT', 'FAULT', 'MODE', 'SEASON', 'SYSTEM'] as const;

export const EventLog: React.FC = () => {
  const events = useSimStore((s) => s.events);
  const [filter, setFilter] = useState<(typeof CATEGORIES)[number]>('ALL');

  const visibleEvents =
    filter === 'ALL' ? events : events.filter((evt) => evt.category === filter);

  const handleExportCsv = () => {
    const header = ['Time', 'Category', 'Severity', 'Rule', 'Message'];
    const rows = visibleEvents.map((e) => [
      e.timeLabel,
      e.category,
      e.severity,
      e.ruleId,
      `"${e.message.replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jalraksha-events-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className="rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--surface-muted)',
                  borderColor: active ? 'var(--accent)' : 'var(--border)',
                  color: active ? '#ffffff' : 'var(--muted)',
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors"
          style={{
            backgroundColor: 'var(--surface-muted)',
            borderColor: 'var(--border)',
            color: 'var(--text)',
          }}
        >
          <Download className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
          Export CSV
        </button>
      </div>

      <div
        className="max-h-64 overflow-auto rounded-xl border"
        style={{ borderColor: 'var(--border)' }}
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead
            className="sticky top-0 border-b"
            style={{
              backgroundColor: 'var(--surface-muted)',
              borderColor: 'var(--border)',
              color: 'var(--muted)',
            }}
          >
            <tr>
              <th className="px-3 py-2 font-semibold">Time</th>
              <th className="px-3 py-2 font-semibold">Category</th>
              <th className="px-3 py-2 font-semibold">Rule</th>
              <th className="px-3 py-2 font-semibold">Event Description</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {visibleEvents.slice(0, 60).map((evt) => {
              const badgeColor =
                evt.severity === 'critical'
                  ? 'var(--status-critical)'
                  : evt.severity === 'warning'
                    ? 'var(--status-warning)'
                    : 'var(--status-normal)';
              const badgeSoft =
                evt.severity === 'critical'
                  ? 'var(--status-critical-soft)'
                  : evt.severity === 'warning'
                    ? 'var(--status-warning-soft)'
                    : 'var(--status-normal-soft)';

              return (
                <tr key={evt.id} style={{ borderColor: 'var(--border)' }}>
                  <td
                    className="whitespace-nowrap px-3 py-2 font-medium tabular-nums"
                    style={{ color: 'var(--muted)' }}
                  >
                    {evt.timeLabel}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{ backgroundColor: badgeSoft, color: badgeColor }}
                    >
                      {evt.category}
                    </span>
                  </td>
                  <td
                    className="whitespace-nowrap px-3 py-2 text-[11px] font-medium"
                    style={{ color: 'var(--text)' }}
                  >
                    {evt.ruleId}
                  </td>
                  <td className="px-3 py-2" style={{ color: 'var(--muted)' }}>
                    {evt.message}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
