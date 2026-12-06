import React from 'react';
import { RuleId } from '../engine/decisionEngine';
import { useSimStore } from '../store/useSimStore';

interface RuleStepDef {
  step: number;
  title: string;
  action: string;
  matches: RuleId[];
}

const RULE_STEPS: RuleStepDef[] = [
  {
    step: 1,
    title: 'Sensor / Communication Failure',
    action: 'Enter FAIL_SAFE & freeze gate at last safe position',
    matches: ['RULE_1_FAIL_SAFE'],
  },
  {
    step: 2,
    title: 'Flood Warning (S2 or S9)',
    action: 'Trigger flood alert & close gate',
    matches: ['RULE_2_FLOOD_PROTOCOL'],
  },
  {
    step: 3,
    title: 'Reservoir <= Safe Minimum (S1)',
    action: 'Refuse release & close gate to protect supply',
    matches: ['RULE_3_RESERVOIR_SAFE_MIN'],
  },
  {
    step: 4,
    title: 'Level / DO / Flow Below Threshold',
    action: 'Proportional sluice gate opening for E-flow recovery',
    matches: ['RULE_4_EFLOW_PROPORTIONAL'],
  },
  {
    step: 5,
    title: 'All Parameters Normal (Hysteresis)',
    action: 'Hold or close gate gradually once margin is stable',
    matches: ['RULE_5_NORMAL_HYSTERESIS_HOLD', 'RULE_5_NORMAL_GRADUAL_CLOSE'],
  },
];

export const RuleStepper: React.FC = () => {
  const lastRuleId = useSimStore((s) => s.sim.lastRuleId);

  return (
    <div className="saas-card p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold" style={{ color: 'var(--text)' }}>
            Rule Priority Hierarchy
          </h3>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Evaluated top-to-bottom every simulation tick
          </p>
        </div>
        {lastRuleId === 'MANUAL_OVERRIDE' && (
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            MANUAL OVERRIDE
          </span>
        )}
      </div>

      <ol className="space-y-2">
        {RULE_STEPS.map((rule) => {
          const isActive = rule.matches.includes(lastRuleId);
          return (
            <li
              key={rule.step}
              className="flex items-start gap-3 rounded-xl border p-3 transition-colors"
              style={{
                backgroundColor: isActive ? 'var(--accent-soft)' : 'var(--surface-muted)',
                borderColor: isActive ? 'var(--accent)' : 'var(--border)',
              }}
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums"
                style={{
                  backgroundColor: isActive ? 'var(--accent)' : 'var(--surface)',
                  color: isActive ? '#ffffff' : 'var(--muted)',
                  border: isActive ? 'none' : '1px solid var(--border)',
                }}
              >
                {rule.step}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
                    {rule.title}
                  </span>
                  {isActive && (
                    <span
                      className="shrink-0 text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: 'var(--accent)' }}
                    >
                      Active
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--muted)' }}>
                  {rule.action}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
