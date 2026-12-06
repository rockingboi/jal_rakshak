import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, Droplets, Fish, ShieldCheck } from 'lucide-react';
import { useSimStore } from '../store/useSimStore';
import { Charts } from '../components/Charts';
import { DecisionCard } from '../components/DecisionCard';
import { EventLog } from '../components/EventLog';
import { GateGauge } from '../components/GateGauge';
import { RuleStepper } from '../components/RuleStepper';
import { ScenarioPanel } from '../components/ScenarioPanel';
import { SettingsPanel } from '../components/SettingsPanel';

export const DecisionSection: React.FC = () => {
  const sim = useSimStore((s) => s.sim);
  const thresholds = useSimStore((s) => s.thresholds);
  const [activeTab, setActiveTab] = useState<'CHARTS' | 'EVENTS'>('CHARTS');

  const reservoirSafetyLabel =
    sim.reservoirLevel <= thresholds.reservoirSafeMin
      ? 'At Safe Minimum'
      : sim.reservoirLevel <= thresholds.reservoirSafeMin + 15
        ? 'Caution'
        : 'Protected';

  return (
    <section
      id="decision"
      aria-labelledby="decision-heading"
      className="scroll-mt-20 py-10"
    >
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6">
        <div>
          <h2
            id="decision-heading"
            className="text-xl font-bold tracking-tight"
            style={{ color: 'var(--text)' }}
          >
            Decision Control System
          </h2>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Rule-based automated gate regulation, manual override, scenario simulation, and impact telemetry
          </p>
        </div>

        {/* Two Columns on Desktop, Stacked on Mobile */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.35 }}
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* Left Column */}
          <div className="space-y-6 lg:col-span-5">
            <GateGauge />
            <DecisionCard />
            <RuleStepper />
          </div>

          {/* Right Column */}
          <div className="space-y-6 lg:col-span-7">
            <ScenarioPanel />
            <SettingsPanel />
          </div>
        </motion.div>

        {/* Below Both Columns: Tabs for Live Charts & Event Log */}
        <div className="saas-card p-5">
          <div
            className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="inline-flex rounded-xl border p-1" style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}>
              <button
                type="button"
                onClick={() => setActiveTab('CHARTS')}
                className="rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: activeTab === 'CHARTS' ? 'var(--accent)' : 'transparent',
                  color: activeTab === 'CHARTS' ? '#ffffff' : 'var(--muted)',
                }}
              >
                Live Charts
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('EVENTS')}
                className="rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: activeTab === 'EVENTS' ? 'var(--accent)' : 'transparent',
                  color: activeTab === 'EVENTS' ? '#ffffff' : 'var(--muted)',
                }}
              >
                Event Log
              </button>
            </div>
            <span className="text-xs" style={{ color: 'var(--muted)' }}>
              Synchronized with 3D Digital Twin &amp; Sensor Telemetry
            </span>
          </div>

          {activeTab === 'CHARTS' ? <Charts /> : <EventLog />}
        </div>

        {/* Impact Row */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="saas-card flex items-center gap-3 p-4">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--status-normal-soft)', color: 'var(--status-normal)' }}
            >
              <Fish className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>
                Fish Health Index
              </div>
              <div className="text-xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {sim.fishHealthIndex.toFixed(0)}%
              </div>
            </div>
          </div>

          <div className="saas-card flex items-center gap-3 p-4">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <CheckCircle className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>
                E-Flow Compliance
              </div>
              <div className="text-xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {sim.eflowCompliancePct.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="saas-card flex items-center gap-3 p-4">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Droplets className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>
                Water Released
              </div>
              <div className="text-xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {sim.waterReleasedM3.toFixed(0)} m³
              </div>
            </div>
          </div>

          <div className="saas-card flex items-center gap-3 p-4">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor:
                  sim.reservoirLevel <= thresholds.reservoirSafeMin
                    ? 'var(--status-critical-soft)'
                    : 'var(--status-normal-soft)',
                color:
                  sim.reservoirLevel <= thresholds.reservoirSafeMin
                    ? 'var(--status-critical)'
                    : 'var(--status-normal)',
              }}
            >
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>
                Reservoir Safety ({sim.reservoirLevel.toFixed(0)}%)
              </div>
              <div className="text-base font-bold" style={{ color: 'var(--text)' }}>
                {reservoirSafetyLabel}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
