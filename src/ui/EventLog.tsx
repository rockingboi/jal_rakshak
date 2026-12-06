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
    <div className="flex h-40 flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] text-[#bbcac6]">
          Recent Telemetry &amp; Actuator Events ({events.length})
        </span>
        <button
          type="button"
          onClick={exportCsv}
          className="flex items-center gap-1 rounded bg-[#4fdbc8]/15 border border-[#4fdbc8]/30 px-2.5 py-1 font-mono text-[10px] font-medium text-[#4fdbc8] hover:bg-[#4fdbc8]/25 transition-all"
        >
          <Download className="h-3 w-3" />
          Export CSV
        </button>
      </div>

      <div className="flex-1 overflow-y-auto rounded-lg border border-[#3c4947]/45 bg-[#161c28]/80">
        <table className="w-full text-left font-mono text-[10px]">
          <thead className="sticky top-0 bg-[#080e1a] text-[#bbcac6] uppercase">
            <tr>
              <th className="px-2.5 py-1.5">Time</th>
              <th className="px-2.5 py-1.5">Type</th>
              <th className="px-2.5 py-1.5">Rule</th>
              <th className="px-2.5 py-1.5">Event Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#3c4947]/30">
            {events.map((e) => (
              <tr key={e.id} className="hover:bg-[#242a36]/50">
                <td className="px-2.5 py-1 text-[#bbcac6] tabular-nums whitespace-nowrap">
                  {e.timeLabel}
                </td>
                <td className="px-2.5 py-1 whitespace-nowrap">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                      e.severity === 'critical'
                        ? 'bg-[#f43f5e]/25 text-[#ffb4ab]'
                        : e.severity === 'warning'
                        ? 'bg-amber-500/25 text-amber-300'
                        : 'bg-[#4fdbc8]/15 text-[#4fdbc8]'
                    }`}
                  >
                    {e.category}
                  </span>
                </td>
                <td className="px-2.5 py-1 text-[#7bd0ff] whitespace-nowrap">{e.ruleId}</td>
                <td className="px-2.5 py-1 font-sans text-[11px] text-[#dde2f3]">{e.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
