import { BarChart3, ChevronDown, ChevronUp, History, Settings } from 'lucide-react';
import { useState } from 'react';
import { useSimStore } from '../store/useSimStore';
import { Charts } from './Charts';
import { EventLog } from './EventLog';
import { SettingsPanel } from './SettingsPanel';

export function BottomPanel() {
  const bottomTab = useSimStore((s) => s.bottomTab);
  const setBottomTab = useSimStore((s) => s.setBottomTab);
  const eventsCount = useSimStore((s) => s.events.length);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <section className="glass-panel pointer-events-auto rounded-2xl p-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setBottomTab('charts');
              setCollapsed(false);
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
              bottomTab === 'charts' && !collapsed
                ? 'bg-teal-500/25 text-teal-200 border border-teal-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Live Charts
          </button>

          <button
            onClick={() => {
              setBottomTab('events');
              setCollapsed(false);
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
              bottomTab === 'events' && !collapsed
                ? 'bg-teal-500/25 text-teal-200 border border-teal-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Event Log ({eventsCount})
          </button>

          <button
            onClick={() => {
              setBottomTab('settings');
              setCollapsed(false);
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
              bottomTab === 'settings' && !collapsed
                ? 'bg-teal-500/25 text-teal-200 border border-teal-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            Thresholds
          </button>
        </div>

        <button
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center gap-1 rounded-lg bg-slate-900/70 px-2 py-1 text-[11px] text-slate-300 hover:text-white border border-slate-700/60"
        >
          {collapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" /> Expand
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" /> Collapse
            </>
          )}
        </button>
      </div>

      {!collapsed && (
        <div className="mt-2">
          {bottomTab === 'charts' && <Charts />}
          {bottomTab === 'events' && <EventLog />}
          {bottomTab === 'settings' && <SettingsPanel />}
        </div>
      )}
    </section>
  );
}
