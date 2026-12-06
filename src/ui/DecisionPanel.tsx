import { RuleId } from '../engine/decisionEngine';
import { useSimStore } from '../store/useSimStore';

const RULE_PRIORITY_LIST: Array<{
  id: RuleId | 'RULE_5_GROUP';
  label: string;
  matches: RuleId[];
}> = [
  { id: 'RULE_1_FAIL_SAFE', label: '1. FAIL_SAFE_SENSOR_COMMS', matches: ['RULE_1_FAIL_SAFE'] },
  { id: 'RULE_2_FLOOD_PROTOCOL', label: '2. FLOOD_SPILLWAY_GUARD', matches: ['RULE_2_FLOOD_PROTOCOL'] },
  {
    id: 'RULE_3_RESERVOIR_SAFE_MIN',
    label: '3. RESERVOIR_SAFE_GUARD',
    matches: ['RULE_3_RESERVOIR_SAFE_MIN'],
  },
  {
    id: 'RULE_4_EFLOW_PROPORTIONAL',
    label: '4. EFLOW_PROPORTIONAL',
    matches: ['RULE_4_EFLOW_PROPORTIONAL'],
  },
  {
    id: 'RULE_5_GROUP',
    label: '5. HYSTERESIS_CONSERVE',
    matches: ['RULE_5_NORMAL_HYSTERESIS_HOLD', 'RULE_5_NORMAL_GRADUAL_CLOSE'],
  },
];

export function DecisionPanel() {
  const sim = useSimStore((s) => s.sim);

  const isCriticalRule =
    sim.lastRuleId === 'RULE_1_FAIL_SAFE' || sim.lastRuleId === 'RULE_2_FLOOD_PROTOCOL';
  const isWarningRule = sim.lastRuleId === 'RULE_3_RESERVOIR_SAFE_MIN';

  return (
    <section className="hud-glass rounded-xl p-3.5 flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-medium text-[#dde2f3]">Decision Engine</h2>
        <span
          className={`h-2 w-2 rounded-full ${
            isCriticalRule
              ? 'bg-[#f43f5e] glow-dot-error animate-pulse'
              : isWarningRule
              ? 'bg-amber-400 glow-dot-amber'
              : 'bg-[#4fdbc8] glow-dot-primary'
          }`}
        />
      </div>

      {/* Active Rule Pill */}
      <div
        className={`rounded-lg border px-2.5 py-1.5 font-mono text-[10px] font-medium tracking-wider ${
          isCriticalRule
            ? 'bg-[#f43f5e]/15 border-[#f43f5e]/50 text-[#ffb4ab]'
            : isWarningRule
            ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
            : 'bg-[#4fdbc8]/15 border-[#4fdbc8]/40 text-[#4fdbc8]'
        }`}
      >
        {sim.lastRuleId}
      </div>

      {/* Plain-English Explanation */}
      <p className="rounded-lg bg-[#161c28]/85 border border-[#3c4947]/45 p-2.5 text-[11px] leading-relaxed text-[#bbcac6]">
        {sim.lastReason}
      </p>

      {/* 5-Step Priority Rule Stack */}
      <div className="flex flex-col gap-1">
        {RULE_PRIORITY_LIST.map((r) => {
          const active = r.matches.includes(sim.lastRuleId);
          return (
            <div
              key={r.id}
              className={`flex items-center justify-between rounded px-2 py-1 font-mono text-[10px] transition-all ${
                active
                  ? isCriticalRule
                    ? 'bg-[#f43f5e]/15 border border-[#f43f5e]/45 text-[#ffb4ab]'
                    : 'bg-[#4fdbc8]/15 border border-[#4fdbc8]/40 text-[#4fdbc8]'
                  : 'bg-[#161c28]/55 text-[#bbcac6]/75'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                {active && (
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      isCriticalRule
                        ? 'bg-[#f43f5e] glow-dot-error'
                        : 'bg-[#4fdbc8] glow-dot-primary'
                    }`}
                  />
                )}
                <span className="truncate">{r.label}</span>
              </span>
              <span className="ml-2 shrink-0 text-[9px]">{active ? 'ACTIVE' : 'IDLE'}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
