import React, { useState } from 'react';
import { Play, RotateCcw, Sparkles, Square, WifiOff, Wrench } from 'lucide-react';
import { AUTO_DEMO_DURATION_SEC, SCENARIOS } from '../engine/scenarios';
import { NODE_CATALOG, SENSOR_IDS, SensorFaultMode, SensorId } from '../engine/sensorCatalog';
import { ScenarioId } from '../engine/thresholds';
import { useSimStore } from '../store/useSimStore';

const SCENARIO_BUTTONS: { id: ScenarioId; label: string }[] = [
  { id: 'NORMAL', label: 'Normal' },
  { id: 'DROUGHT', label: 'Drought' },
  { id: 'LOW_DO', label: 'Low DO (Heat Wave)' },
  { id: 'FLOOD', label: 'Flood Warning' },
  { id: 'RESERVOIR_LOW', label: 'Reservoir Low' },
];

export const ScenarioPanel: React.FC = () => {
  const sim = useSimStore((s) => s.sim);
  const autoDemo = useSimStore((s) => s.autoDemo);
  const applyScenario = useSimStore((s) => s.applyScenario);
  const setSeason = useSimStore((s) => s.setSeason);
  const setSensorFault = useSimStore((s) => s.setSensorFault);
  const setCommLink = useSimStore((s) => s.setCommLink);
  const restoreAllSensorsAndComms = useSimStore((s) => s.restoreAllSensorsAndComms);
  const resetSimulation = useSimStore((s) => s.resetSimulation);
  const startAutoDemo = useSimStore((s) => s.startAutoDemo);
  const stopAutoDemo = useSimStore((s) => s.stopAutoDemo);

  const [selectedSensor, setSelectedSensor] = useState<SensorId>('S4');

  const currentFault = sim.sensorFaults[selectedSensor];
  const anySensorFault = Object.values(sim.sensorFaults).some((f) => f !== 'OK');
  const demoPct = Math.min(100, (autoDemo.elapsedSec / AUTO_DEMO_DURATION_SEC) * 100);

  const triggerSensorFault = (fault: SensorFaultMode) => {
    setSensorFault(selectedSensor, fault);
  };

  return (
    <div className="saas-card p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold" style={{ color: 'var(--text)' }}>
            Scenario Control &amp; Fault Injection
          </h3>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Trigger environmental events, sensor failures, or guided Auto Demo
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetSimulation}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--surface-muted)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={() => (autoDemo.active ? stopAutoDemo() : startAutoDemo())}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-white transition-colors"
            style={{
              backgroundColor: autoDemo.active ? 'var(--status-critical)' : 'var(--accent)',
            }}
          >
            {autoDemo.active ? (
              <>
                <Square className="h-3.5 w-3.5" />
                Stop Demo
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Auto Demo
              </>
            )}
          </button>
        </div>
      </div>

      {/* Auto Demo Progress Banner */}
      {autoDemo.active && (
        <div
          className="rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent)',
          }}
        >
          <div className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--accent)' }}>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Auto Demo Sequence
            </span>
            <span className="tabular-nums">
              {Math.floor(autoDemo.elapsedSec)}s / {AUTO_DEMO_DURATION_SEC}s
            </span>
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--text)' }}>
            {autoDemo.currentCaption}
          </p>
          <div
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--surface)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${demoPct}%`, backgroundColor: 'var(--accent)' }}
            />
          </div>
        </div>
      )}

      {/* Scenario Presets */}
      <div>
        <div className="mb-2 text-xs font-medium" style={{ color: 'var(--muted)' }}>
          Environmental Scenarios
        </div>
        <div className="flex flex-wrap gap-2">
          {SCENARIO_BUTTONS.map((btn) => {
            const active = sim.scenario === btn.id && !autoDemo.active;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => applyScenario(btn.id)}
                title={SCENARIOS[btn.id].description}
                className="rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--surface-muted)',
                  borderColor: active ? 'var(--accent)' : 'var(--border)',
                  color: active ? '#ffffff' : 'var(--text)',
                }}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Season + Communication Loss Toggles */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div
          className="flex items-center justify-between rounded-xl border px-3.5 py-2.5"
          style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
        >
          <div>
            <div className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
              Breeding Season
            </div>
            <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
              Applies spawning E-flow multiplier
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={sim.season === 'BREEDING'}
            onClick={() => setSeason(sim.season === 'BREEDING' ? 'NORMAL' : 'BREEDING')}
            className="rounded-full px-3 py-1 text-xs font-semibold transition-colors"
            style={{
              backgroundColor:
                sim.season === 'BREEDING' ? 'var(--accent)' : 'var(--surface)',
              color: sim.season === 'BREEDING' ? '#ffffff' : 'var(--muted)',
              border: '1px solid var(--border)',
            }}
          >
            {sim.season === 'BREEDING' ? 'ON' : 'OFF'}
          </button>
        </div>

        <div
          className="flex items-center justify-between rounded-xl border px-3.5 py-2.5"
          style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2">
            <WifiOff
              className="h-4 w-4 shrink-0"
              style={{ color: sim.commLink ? 'var(--muted)' : 'var(--status-critical)' }}
            />
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
                Communication Loss
              </div>
              <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
                Drop LoRa / GSM telemetry
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={!sim.commLink}
            onClick={() => setCommLink(!sim.commLink)}
            className="rounded-full px-3 py-1 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: !sim.commLink ? 'var(--status-critical)' : 'var(--surface)',
              color: !sim.commLink ? '#ffffff' : 'var(--muted)',
              border: '1px solid var(--border)',
            }}
          >
            {sim.commLink ? 'Healthy' : 'Lost'}
          </button>
        </div>
      </div>

      {/* Sensor Failure / Noisy-Drift Control */}
      <div
        className="rounded-xl border p-3.5"
        style={{ backgroundColor: 'var(--surface-muted)', borderColor: 'var(--border)' }}
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text)' }}>
            <Wrench className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            Sensor Failure &amp; Signal Faults (S1–S9)
          </span>
          {(anySensorFault || !sim.commLink) && (
            <button
              type="button"
              onClick={restoreAllSensorsAndComms}
              className="text-[11px] font-semibold"
              style={{ color: 'var(--accent)' }}
            >
              Restore All Healthy
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSensor}
            onChange={(e) => setSelectedSensor(e.target.value as SensorId)}
            aria-label="Select sensor node for fault injection"
            className="flex-1 min-w-[170px] rounded-xl border px-3 py-1.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            {SENSOR_IDS.map((id) => (
              <option key={id} value={id}>
                {id} — {NODE_CATALOG[id].shortName} ({sim.sensorFaults[id]})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => triggerSensorFault('OFFLINE')}
            className="rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor:
                currentFault === 'OFFLINE' ? 'var(--status-critical)' : 'var(--surface)',
              borderColor:
                currentFault === 'OFFLINE' ? 'var(--status-critical)' : 'var(--border)',
              color: currentFault === 'OFFLINE' ? '#ffffff' : 'var(--text)',
            }}
          >
            Offline
          </button>

          <button
            type="button"
            onClick={() => triggerSensorFault('DRIFT')}
            className="rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor:
                currentFault === 'DRIFT' ? 'var(--status-warning)' : 'var(--surface)',
              borderColor:
                currentFault === 'DRIFT' ? 'var(--status-warning)' : 'var(--border)',
              color: currentFault === 'DRIFT' ? '#ffffff' : 'var(--text)',
            }}
          >
            Noisy / Drifting
          </button>

          <button
            type="button"
            onClick={() => triggerSensorFault('OK')}
            className="rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors"
            style={{
              backgroundColor:
                currentFault === 'OK' ? 'var(--status-normal-soft)' : 'var(--surface)',
              borderColor: 'var(--border)',
              color: currentFault === 'OK' ? 'var(--status-normal)' : 'var(--muted)',
            }}
          >
            Healthy
          </button>
        </div>
      </div>
    </div>
  );
};
