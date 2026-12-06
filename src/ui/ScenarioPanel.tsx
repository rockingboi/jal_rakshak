import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { SCENARIOS } from '../engine/scenarios';
import { NODE_CATALOG, SENSOR_IDS, SensorFaultMode, SensorId } from '../engine/sensorCatalog';
import { ScenarioId } from '../engine/thresholds';
import { CameraPreset, useSimStore } from '../store/useSimStore';

const SCENARIO_ORDER: ScenarioId[] = [
  'NORMAL',
  'DROUGHT',
  'LOW_DO',
  'FLOOD',
  'RESERVOIR_LOW',
  'SENSOR_FAILURE',
  'COMMS_LOSS',
];

const CAMERA_BUTTONS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'OVERVIEW', label: 'Overview' },
  { id: 'DAM_GATE', label: 'Dam & Gate' },
  { id: 'FISH_VIEW', label: 'Fish View' },
  { id: 'CONTROL_ROOM', label: 'Control Room' },
  { id: 'SENSOR_TOUR', label: 'Sensor Tour' },
];

export function ScenarioPanel() {
  const sim = useSimStore((s) => s.sim);
  const showOptional = useSimStore((s) => s.thresholds.showOptionalSensors);
  const cameraPreset = useSimStore((s) => s.cameraPreset);

  const applyScenario = useSimStore((s) => s.applyScenario);
  const setSeason = useSimStore((s) => s.setSeason);
  const setSensorFault = useSimStore((s) => s.setSensorFault);
  const restoreAllSensorsAndComms = useSimStore((s) => s.restoreAllSensorsAndComms);
  const setEnvSliders = useSimStore((s) => s.setEnvSliders);
  const resetSimulation = useSimStore((s) => s.resetSimulation);
  const setCameraPreset = useSimStore((s) => s.setCameraPreset);

  const [targetSensor, setTargetSensor] = useState<SensorId>('S4');

  const visibleSensors = SENSOR_IDS.filter(
    (id) => showOptional || !NODE_CATALOG[id].optional
  );
  const anyFault = Object.values(sim.sensorFaults).some((f) => f !== 'OK');

  return (
    <section className="hud-glass rounded-xl p-3.5 flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-medium text-[#dde2f3]">
          Scenario &amp; Camera Studio
        </h2>
        <button
          type="button"
          onClick={resetSimulation}
          className="flex items-center gap-1 rounded bg-[#161c28]/85 px-2 py-0.5 font-mono text-[10px] text-[#bbcac6] hover:text-[#4fdbc8] border border-[#3c4947]/55 transition-all"
          title="Reset simulation"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* 2-Column Scenario Preset Grid */}
      <div className="grid grid-cols-2 gap-1.5">
        {SCENARIO_ORDER.map((id) => {
          const active = sim.scenario === id;
          const isDanger = id === 'FLOOD' || id === 'SENSOR_FAILURE' || id === 'COMMS_LOSS';
          return (
            <button
              key={id}
              type="button"
              onClick={() => applyScenario(id)}
              className={`rounded-lg border px-2 py-1.5 font-mono text-[10px] font-medium transition-all ${
                active
                  ? isDanger
                    ? 'bg-[#f43f5e]/20 border-[#f43f5e]/60 text-[#ffb4ab] font-semibold'
                    : 'bg-[#4fdbc8]/20 border-[#4fdbc8]/50 text-[#4fdbc8] font-semibold'
                  : 'bg-[#161c28]/80 border-[#3c4947]/55 text-[#bbcac6] hover:border-[#4fdbc8]/40 hover:text-[#dde2f3]'
              }`}
            >
              {SCENARIOS[id].shortLabel}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setSeason(sim.season === 'BREEDING' ? 'NORMAL' : 'BREEDING')}
          className={`rounded-lg border px-2 py-1.5 font-mono text-[10px] font-medium transition-all ${
            sim.season === 'BREEDING'
              ? 'bg-[#4edea3]/15 border-[#4edea3]/45 text-[#4edea3] font-semibold'
              : 'bg-[#161c28]/80 border-[#3c4947]/55 text-[#bbcac6] hover:border-[#4edea3]/40'
          }`}
        >
          {sim.season === 'BREEDING' ? 'Breeding: ON' : 'Breeding: OFF'}
        </button>
      </div>

      {/* Per-Sensor Fault Injector */}
      <div className="flex flex-col gap-1.5 rounded-lg bg-[#161c28]/85 p-2 border border-[#3c4947]/45">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] text-[#bbcac6]">Fault Injector</span>
          <select
            value={targetSensor}
            onChange={(e) => setTargetSensor(e.target.value as SensorId)}
            className="rounded bg-[#080e1a] px-1.5 py-0.5 font-mono text-[10px] text-[#dde2f3] border border-[#3c4947]/70 focus:border-[#4fdbc8] focus:outline-none"
          >
            {visibleSensors.map((id) => (
              <option key={id} value={id}>
                {id} — {NODE_CATALOG[id].shortName}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {(['OK', 'OFFLINE', 'DRIFT'] as SensorFaultMode[]).map((mode) => {
            const active = sim.sensorFaults[targetSensor] === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setSensorFault(targetSensor, mode)}
                className={`rounded py-0.5 font-mono text-[10px] font-medium border transition-all ${
                  active
                    ? mode === 'OK'
                      ? 'bg-[#4edea3]/20 border-[#4edea3]/50 text-[#4edea3]'
                      : mode === 'OFFLINE'
                      ? 'bg-[#f43f5e]/25 border-[#f43f5e]/60 text-[#ffb4ab]'
                      : 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                    : 'bg-[#242a36]/80 border-transparent text-[#bbcac6] hover:text-[#dde2f3]'
                }`}
              >
                {mode === 'DRIFT' ? 'Drift' : mode === 'OFFLINE' ? 'Offline' : 'OK'}
              </button>
            );
          })}
        </div>

        {anyFault && (
          <button
            type="button"
            onClick={restoreAllSensorsAndComms}
            className="rounded bg-[#4edea3]/20 border border-[#4edea3]/45 py-1 font-mono text-[10px] font-semibold text-[#4edea3] hover:bg-[#4edea3]/30"
          >
            Restore All Sensors
          </button>
        )}
      </div>

      {/* Environmental Sliders */}
      <div className="flex flex-col gap-1.5 border-t border-[#3c4947]/40 pt-2">
        <div className="flex flex-col gap-0.5">
          <div className="flex justify-between font-mono text-[10px] text-[#bbcac6]">
            <span>Reservoir</span>
            <span className="text-[#4fdbc8] tabular-nums">{sim.reservoirLevel.toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={98}
            step={1}
            value={sim.reservoirLevel}
            onChange={(e) => setEnvSliders({ reservoirLevel: Number(e.target.value) })}
            className="h-1 w-full cursor-pointer appearance-none rounded-lg bg-[#242a36] accent-[#4fdbc8]"
          />
        </div>

        <div className="flex flex-col gap-0.5">
          <div className="flex justify-between font-mono text-[10px] text-[#bbcac6]">
            <span>Rainfall</span>
            <span className="text-[#7bd0ff] tabular-nums">{sim.rainfallInflow.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={3.8}
            step={0.05}
            value={sim.rainfallInflow}
            onChange={(e) => setEnvSliders({ rainfallInflow: Number(e.target.value) })}
            className="h-1 w-full cursor-pointer appearance-none rounded-lg bg-[#242a36] accent-[#7bd0ff]"
          />
        </div>

        <div className="flex flex-col gap-0.5">
          <div className="flex justify-between font-mono text-[10px] text-[#bbcac6]">
            <span>Temp</span>
            <span className="text-[#4edea3] tabular-nums">{sim.ambientTemp.toFixed(1)} °C</span>
          </div>
          <input
            type="range"
            min={12}
            max={42}
            step={0.5}
            value={sim.ambientTemp}
            onChange={(e) => setEnvSliders({ ambientTemp: Number(e.target.value) })}
            className="h-1 w-full cursor-pointer appearance-none rounded-lg bg-[#242a36] accent-[#4edea3]"
          />
        </div>
      </div>

      {/* Camera Views */}
      <div className="flex flex-wrap gap-1.5 border-t border-[#3c4947]/40 pt-2">
        {CAMERA_BUTTONS.map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => setCameraPreset(btn.id)}
            className={`rounded px-2 py-1 font-mono text-[10px] transition-all border ${
              cameraPreset === btn.id
                ? 'bg-[#4fdbc8]/20 border-[#4fdbc8]/45 text-[#4fdbc8]'
                : 'bg-[#161c28]/80 border-[#3c4947]/55 text-[#bbcac6] hover:text-[#dde2f3]'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>
    </section>
  );
}
