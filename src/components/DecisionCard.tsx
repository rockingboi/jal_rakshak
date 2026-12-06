import React from 'react';
import { Cpu } from 'lucide-react';
import { getEffectiveThresholds } from '../engine/thresholds';
import { useSimStore } from '../store/useSimStore';

export const DecisionCard: React.FC = () => {
  const sim = useSimStore((s) => s.sim);
  const thresholds = useSimStore((s) => s.thresholds);
  const eff = getEffectiveThresholds(thresholds, sim.season);

  const severityColor =
    sim.lastRuleId === 'RULE_1_FAIL_SAFE' ||
    sim.lastRuleId === 'RULE_2_FLOOD_PROTOCOL' ||
    sim.lastRuleId === 'RULE_3_RESERVOIR_SAFE_MIN'
      ? 'var(--status-critical)'
      : sim.lastRuleId === 'RULE_4_EFLOW_PROPORTIONAL'
        ? 'var(--status-warning)'
        : sim.lastRuleId === 'MANUAL_OVERRIDE'
          ? 'var(--accent)'
          : 'var(--status-normal)';

  const severitySoft =
    sim.lastRuleId === 'RULE_1_FAIL_SAFE' ||
    sim.lastRuleId === 'RULE_2_FLOOD_PROTOCOL' ||
    sim.lastRuleId === 'RULE_3_RESERVOIR_SAFE_MIN'
      ? 'var(--status-critical-soft)'
      : sim.lastRuleId === 'RULE_4_EFLOW_PROPORTIONAL'
        ? 'var(--status-warning-soft)'
        : sim.lastRuleId === 'MANUAL_OVERRIDE'
          ? 'var(--accent-soft)'
          : 'var(--status-normal-soft)';

  return (
    <div className="saas-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Cpu className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-semibold" style={{ color: 'var(--text)' }}>
              Decision Engine
            </h3>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              Current Rule Fired &amp; Explainable Rationale
            </p>
          </div>
        </div>

        <span
          className="rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide"
          style={{
            backgroundColor: severitySoft,
            color: severityColor,
          }}
        >
          {sim.lastRuleId}
        </span>
      </div>

      <blockquote
        className="mt-4 rounded-xl border-l-4 p-3.5 text-sm leading-relaxed"
        style={{
          backgroundColor: 'var(--surface-muted)',
          borderLeftColor: severityColor,
          color: 'var(--text)',
        }}
      >
        {sim.lastReason}
      </blockquote>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div
          className="rounded-xl border px-3 py-2"
          style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
        >
          <div className="text-[10px] uppercase" style={{ color: 'var(--muted)' }}>
            Min Level
          </div>
          <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--text)' }}>
            {eff.minDownstreamLevel.toFixed(2)} m
          </div>
        </div>
        <div
          className="rounded-xl border px-3 py-2"
          style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
        >
          <div className="text-[10px] uppercase" style={{ color: 'var(--muted)' }}>
            Min Flow
          </div>
          <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--text)' }}>
            {eff.minFlowRate.toFixed(1)} m³/s
          </div>
        </div>
        <div
          className="rounded-xl border px-3 py-2"
          style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
        >
          <div className="text-[10px] uppercase" style={{ color: 'var(--muted)' }}>
            Min DO
          </div>
          <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--text)' }}>
            {eff.minDO.toFixed(1)} mg/L
          </div>
        </div>
        <div
          className="rounded-xl border px-3 py-2"
          style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
        >
          <div className="text-[10px] uppercase" style={{ color: 'var(--muted)' }}>
            Res. Safe Min
          </div>
          <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--text)' }}>
            {thresholds.reservoirSafeMin.toFixed(0)}%
          </div>
        </div>
      </div>
    </div>
  );
};
