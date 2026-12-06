import React, { useEffect, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Clock, Gauge, Pause, Play } from 'lucide-react';
import { formatSimClock } from '../engine/simulation';
import { getEffectiveThresholds } from '../engine/thresholds';
import { useSimStore } from '../store/useSimStore';

export const Hero: React.FC = () => {
  const sim = useSimStore((s) => s.sim);
  const thresholds = useSimStore((s) => s.thresholds);
  const simSpeed = useSimStore((s) => s.simSpeed);
  const isPaused = useSimStore((s) => s.isPaused);
  const setSimSpeed = useSimStore((s) => s.setSimSpeed);
  const togglePaused = useSimStore((s) => s.togglePaused);

  const [wallTime, setWallTime] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setWallTime(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const eff = getEffectiveThresholds(thresholds, sim.season);
  const hasFault =
    !sim.commLink || Object.values(sim.sensorFaults).some((f) => f !== 'OK');
  const belowEflow =
    sim.downstreamLevel < eff.minDownstreamLevel ||
    sim.flowRate < eff.minFlowRate ||
    sim.DO < eff.minDO;
  const actionRequired =
    sim.mode === 'FAIL_SAFE' ||
    sim.floodStatus ||
    sim.reservoirLevel <= thresholds.reservoirSafeMin ||
    hasFault ||
    belowEflow;

  return (
    <section
      id="sensors"
      className="scroll-mt-20 pt-8 pb-4"
      aria-labelledby="hero-heading"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div
          className="saas-card flex flex-col gap-5 p-6 lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: actionRequired
                    ? 'var(--status-warning-soft)'
                    : 'var(--status-normal-soft)',
                  color: actionRequired ? 'var(--status-warning)' : 'var(--status-normal)',
                }}
              >
                {actionRequired ? (
                  <AlertTriangle className="h-3.5 w-3.5" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                {actionRequired ? 'Action required' : 'All parameters normal'}
              </span>

              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium"
                style={{
                  backgroundColor: 'var(--surface-muted)',
                  borderColor: 'var(--border)',
                  color: 'var(--muted)',
                }}
              >
                <Activity className="h-3 w-3" style={{ color: 'var(--accent)' }} />
                Season: {sim.season === 'BREEDING' ? 'Breeding (1.2x E-Flow)' : 'Normal'}
              </span>
            </div>

            <h1
              id="hero-heading"
              className="text-2xl font-bold tracking-tight sm:text-3xl"
              style={{ color: 'var(--text)' }}
            >
              JalRaksha Environmental Flow &amp; Dam Gate Monitor
            </h1>
            <p className="max-w-2xl text-sm" style={{ color: 'var(--muted)' }}>
              Real-time sensor telemetry and automated sluice-gate regulation maintaining minimum
              downstream E-flow so freshwater aquatic life survives.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Live Clock */}
            <div
              className="flex items-center gap-2 rounded-xl border px-3.5 py-2"
              style={{
                backgroundColor: 'var(--surface-muted)',
                borderColor: 'var(--border)',
              }}
            >
              <Clock className="h-4 w-4" style={{ color: 'var(--accent)' }} />
              <div className="leading-tight">
                <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                  Local / Sim Clock
                </div>
                <div
                  className="text-xs font-semibold tabular-nums"
                  style={{ color: 'var(--text)' }}
                >
                  {wallTime} &middot; +{formatSimClock(sim.simTimeSec)}
                </div>
              </div>
            </div>

            {/* Simulation Speed */}
            <div
              className="flex items-center gap-1 rounded-xl border p-1"
              style={{
                backgroundColor: 'var(--surface-muted)',
                borderColor: 'var(--border)',
              }}
              role="group"
              aria-label="Simulation speed"
            >
              <span className="flex items-center gap-1 px-2 text-[11px] font-medium" style={{ color: 'var(--muted)' }}>
                <Gauge className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                Speed
              </span>
              {([1, 5, 20] as const).map((spd) => {
                const active = simSpeed === spd;
                return (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setSimSpeed(spd)}
                    className="rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'transparent',
                      color: active ? '#ffffff' : 'var(--muted)',
                    }}
                  >
                    {spd}x
                  </button>
                );
              })}
              <button
                type="button"
                onClick={togglePaused}
                aria-label={isPaused ? 'Resume simulation' : 'Pause simulation'}
                className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-lg border transition-colors"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: isPaused ? 'var(--status-warning)' : 'var(--text)',
                }}
                title={isPaused ? 'Resume simulation' : 'Pause simulation'}
              >
                {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
