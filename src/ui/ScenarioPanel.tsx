import { Camera, FlaskConical, RotateCcw } from 'lucide-react';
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
  { id: 'SENSOR_TOUR', label: '🧭 Sensor Tour' },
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
    <div className="glass-panel rounded-2xl p-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
          <FlaskConical className="h-3.5 w-3.5" />
          Scenario Controls
        </h2>
        <button
          onClick={resetSimulation}
          className="flex items-center gap-1 rounded-md bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-300 hover:text-white border border-slate-700"
          title="Reset simulation"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Scenario Preset Grid */}
      <div className="grid grid-cols-2 gap-1.5">
        {SCENARIO_ORDER.map((id) => {
          const active = sim.scenario === id;
          const isDanger = id === 'FLOOD' || id === 'SENSOR_FAILURE' || id === 'COMMS_LOSS';
          return (
            <button
              key={id}
              onClick={() => applyScenario(id)}
              className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium transition ${
                active
                  ? isDanger
                    ? 'bg-red-500/25 border-red-400/60 text-red-100'
                    : 'bg-teal-500/25 border-teal-400/60 text-teal-100'
                  : 'bg-slate-900/70 border-slate-700/60 text-slate-300 hover:border-slate-500'
              }`}
            >
              {SCENARIOS[id].shortLabel}
            </button>
          );
        })}

        <button
          onClick={() => setSeason(sim.season === 'BREEDING' ? 'NORMAL' : 'BREEDING')}
          className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium transition ${
            sim.season === 'BREEDING'
              ? 'bg-amber-500/25 border-amber-400/60 text-amber-100'
              : 'bg-slate-900/70 border-slate-700/60 text-slate-300 hover:border-slate-500'
          }`}
        >
          {sim.season === 'BREEDING' ? '🐟 Breeding: ON' : '🐟 Breeding: OFF'}
        </button>
      </div>

      {/* Per-Sensor Fault Injection (Offline or Noisy/Drifting) */}
      <div className="rounded-xl bg-slate-900/75 p-2 border border-slate-700/60 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold text-slate-300">Inject Fault:</span>
          <select
            value={targetSensor}
            onChange={(e) => setTargetSensor(e.target.value as SensorId)}
            className="flex-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-200 border border-slate-700 focus:outline-none"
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
                onClick={() => setSensorFault(targetSensor, mode)}
                className={`rounded py-1 text-[10px] font-semibold border transition ${
                  active
                    ? mode === 'OK'
                      ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                      : mode === 'OFFLINE'
                      ? 'bg-red-500/30 border-red-400/60 text-red-200'
                      : 'bg-amber-500/30 border-amber-400/60 text-amber-200'
                    : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                {mode === 'DRIFT' ? 'Noisy/Drift' : mode}
              </button>
            );
          })}
        </div>

        {anyFault && (
          <button
            onClick={restoreAllSensorsAndComms}
            className="rounded bg-emerald-500/20 border border-emerald-400/40 py-0.5 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
          >
            Restore All Sensors
          </button>
        )}
      </div>

      {/* Environmental Sliders */}
      <div className="flex flex-col gap-1.5 text-[10px] text-slate-300 border-t border-slate-800 pt-2">
        <div>
          <div className="flex justify-between">
            <span>S1 Reservoir Level</span>
            <span className="font-mono text-sky-300">{sim.reservoirLevel.toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={98}
            step={1}
            value={sim.reservoirLevel}
            onChange={(e) => setEnvSliders({ reservoirLevel: Number(e.target.value) })}
            className="w-full accent-sky-400 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between">
            <span>Rainfall / Inflow</span>
            <span className="font-mono text-teal-300">{sim.rainfallInflow.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={3.8}
            step={0.05}
            value={sim.rainfallInflow}
            onChange={(e) => setEnvSliders({ rainfallInflow: Number(e.target.value) })}
            className="w-full accent-teal-400 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between">
            <span>S5 Ambient Temp</span>
            <span className="font-mono text-amber-300">{sim.ambientTemp.toFixed(1)}°C</span>
          </div>
          <input
            type="range"
            min={12}
            max={42}
            step={0.5}
            value={sim.ambientTemp}
            onChange={(e) => setEnvSliders({ ambientTemp: Number(e.target.value) })}
            className="w-full accent-amber-400 cursor-pointer"
          />
        </div>
      </div>

      {/* 3D Camera Presets */}
      <div className="border-t border-slate-800 pt-2">
        <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          <Camera className="h-3 w-3 text-teal-400" />
          Camera Views
        </div>
        <div className="grid grid-cols-2 gap-1">
          {CAMERA_BUTTONS.map((btn) => (
            <button
              key={btn.id}
              onClick={() => setCameraPreset(btn.id)}
              className={`rounded-md px-2 py-1 text-[10px] font-medium transition border ${
                btn.id === 'SENSOR_TOUR' ? 'col-span-2' : ''
              } ${
                cameraPreset === btn.id
                  ? 'bg-cyan-500/25 border-cyan-400/50 text-cyan-100'
                  : 'bg-slate-900/70 border-slate-700/60 text-slate-300 hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
