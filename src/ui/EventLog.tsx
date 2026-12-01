import { Download } from 'lucide-react';
import { useSimStore } from '../store/useSimStore';

export function EventLog() {
  const events = useSimStore((s) => s.events);

  const exportCsv = () => {
    const header = 'Time,Category,Severity,Rule,Message\n';
    const rows = events
      .map(
        (e) =>
          `"${e.timeLabel}","${e.category}","${e.severity}","${e.ruleId}","${e.message.replace(
            /"/g,
            '""'
          )}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jalraksha-events-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-44 flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-400">
          Showing {events.length} timestamped decision &amp; system events
        </span>
        <button
          onClick={exportCsv}
          className="flex items-center gap-1 rounded-lg bg-teal-500/20 border border-teal-400/40 px-2.5 py-1 text-[11px] font-semibold text-teal-200 hover:bg-teal-500/30"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      <div className="flex-1 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/60">
        <table className="w-full text-left text-[11px]">
          <thead className="sticky top-0 bg-slate-900 text-slate-400 uppercase text-[10px]">
            <tr>
              <th className="px-2.5 py-1.5">Time</th>
              <th className="px-2.5 py-1.5">Type</th>
              <th className="px-2.5 py-1.5">Rule</th>
              <th className="px-2.5 py-1.5">Event Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {events.map((e) => (
              <tr key={e.id} className="hover:bg-slate-800/40">
                <td className="px-2.5 py-1 font-mono text-slate-400 whitespace-nowrap">
                  {e.timeLabel}
                </td>
                <td className="px-2.5 py-1 whitespace-nowrap">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                      e.severity === 'critical'
                        ? 'bg-red-500/25 text-red-300'
                        : e.severity === 'warning'
                        ? 'bg-amber-500/25 text-amber-300'
                        : 'bg-teal-500/20 text-teal-300'
                    }`}
                  >
                    {e.category}
                  </span>
                </td>
                <td className="px-2.5 py-1 font-mono text-[10px] text-slate-300 whitespace-nowrap">
                  {e.ruleId}
                </td>
                <td className="px-2.5 py-1 text-slate-200">{e.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
