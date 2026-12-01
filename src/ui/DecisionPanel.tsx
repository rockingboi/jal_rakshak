import { BrainCircuit } from 'lucide-react';
import { RuleId } from '../engine/decisionEngine';
import { useSimStore } from '../store/useSimStore';

const RULE_PRIORITY_LIST: Array<{ id: RuleId | 'RULE_5_GROUP'; label: string; matches: RuleId[] }> = [
  { id: 'RULE_1_FAIL_SAFE', label: '1. Sensor/Comms Fault -> FAIL-SAFE', matches: ['RULE_1_FAIL_SAFE'] },
  { id: 'RULE_2_FLOOD_PROTOCOL', label: '2. Flood Warning -> Close Gate', matches: ['RULE_2_FLOOD_PROTOCOL'] },
  { id: 'RULE_3_RESERVOIR_SAFE_MIN', label: '3. Reservoir <= Min -> Block Release', matches: ['RULE_3_RESERVOIR_SAFE_MIN'] },
  { id: 'RULE_4_EFLOW_PROPORTIONAL', label: '4. E-Flow Deficit -> Proportional Open', matches: ['RULE_4_EFLOW_PROPORTIONAL'] },
  {
    id: 'RULE_5_GROUP',
    label: '5. Normal / Hysteresis -> Gradual Close',
    matches: ['RULE_5_NORMAL_HYSTERESIS_HOLD', 'RULE_5_NORMAL_GRADUAL_CLOSE'],
  },
];

export function DecisionPanel() {
  const sim = useSimStore((s) => s.sim);

  return (
    <div className="glass-panel rounded-2xl p-3">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
          <BrainCircuit className="h-3.5 w-3.5" />
          Decision Engine
        </h2>
        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-teal-300 border border-slate-700">
          {sim.lastRuleId}
        </span>
      </div>

      {/* Plain-Language Explanation */}
      <div className="rounded-xl bg-slate-900/80 border border-teal-500/25 p-2.5 text-xs leading-relaxed text-slate-200">
        {sim.lastReason}
      </div>

      {/* Priority Rule Stack */}
      <div className="mt-2.5 flex flex-col gap-1">
        {RULE_PRIORITY_LIST.map((r) => {
          const active = r.matches.includes(sim.lastRuleId);
          return (
            <div
              key={r.id}
              className={`flex items-center justify-between rounded-lg px-2 py-1 text-[10px] transition ${
                active
                  ? 'bg-teal-500/20 text-teal-200 border border-teal-400/45 font-semibold'
                  : 'text-slate-400 bg-slate-900/40'
              }`}
            >
              <span>{r.label}</span>
              {active && <span className="h-1.5 w-1.5 rounded-full bg-teal-400 animate-pulse" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
