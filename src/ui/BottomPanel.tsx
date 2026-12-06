import { ChevronDown, ChevronUp } from 'lucide-react';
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
    <section className="hud-glass pointer-events-auto flex flex-col rounded-xl overflow-hidden transition-all duration-200">
      {/* Drawer Header */}
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#3c4947]/45">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setBottomTab('charts');
              setCollapsed(false);
            }}
            className={`rounded-lg px-2.5 py-1 font-mono text-[11px] transition-all ${
              bottomTab === 'charts' && !collapsed
                ? 'bg-[#4fdbc8]/20 border border-[#4fdbc8]/40 text-[#4fdbc8]'
                : 'text-[#bbcac6] hover:text-[#dde2f3]'
            }`}
          >
            Live Charts
          </button>

          <button
            type="button"
            onClick={() => {
              setBottomTab('events');
              setCollapsed(false);
            }}
            className={`rounded-lg px-2.5 py-1 font-mono text-[11px] transition-all ${
              bottomTab === 'events' && !collapsed
                ? 'bg-[#4fdbc8]/20 border border-[#4fdbc8]/40 text-[#4fdbc8]'
                : 'text-[#bbcac6] hover:text-[#dde2f3]'
            }`}
          >
            Event Log ({eventsCount})
          </button>

          <button
            type="button"
            onClick={() => {
              setBottomTab('settings');
              setCollapsed(false);
            }}
            className={`rounded-lg px-2.5 py-1 font-mono text-[11px] transition-all ${
              bottomTab === 'settings' && !collapsed
                ? 'bg-[#4fdbc8]/20 border border-[#4fdbc8]/40 text-[#4fdbc8]'
                : 'text-[#bbcac6] hover:text-[#dde2f3]'
            }`}
          >
            Thresholds
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center gap-1 rounded px-2 py-1 font-mono text-[11px] text-[#bbcac6] hover:text-[#4fdbc8] transition-all"
        >
          {collapsed ? (
            <>
              <span>Expand</span>
              <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              <span>Collapse</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>

      {!collapsed && (
        <div className="p-2.5">
          {bottomTab === 'charts' && <Charts />}
          {bottomTab === 'events' && <EventLog />}
          {bottomTab === 'settings' && <SettingsPanel />}
        </div>
      )}
    </section>
  );
}
