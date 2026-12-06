import { create } from 'zustand';
import { useTourStore } from './useTourStore';
import {
  AUTO_DEMO_DURATION_SEC,
  AUTO_DEMO_TIMELINE,
  SCENARIOS,
} from '../engine/scenarios';
import {
  NODE_CATALOG,
  SENSOR_IDS,
  SceneNodeId,
  SensorFaultMode,
  SensorId,
} from '../engine/sensorCatalog';
import {
  EventLogEntry,
  SimTelemetryPoint,
  SimulationState,
  createInitialSimState,
  formatSimClock,
  stepSimulation,
} from '../engine/simulation';
import {
  DEFAULT_THRESHOLDS,
  ScenarioId,
  Season,
  SystemMode,
  Thresholds,
  createHealthySensorFaultMap,
} from '../engine/thresholds';

export type CameraPreset =
  | 'OVERVIEW'
  | 'DAM_GATE'
  | 'FISH_VIEW'
  | 'CONTROL_ROOM'
  | 'SENSOR_TOUR'
  | 'FOCUS_NODE';

export type BottomTab = 'charts' | 'events' | 'settings';

export interface ToastNotification {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  ts: number;
}

export interface AutoDemoState {
  active: boolean;
  elapsedSec: number;
  currentTitle: string;
  currentCaption: string;
  lastCueIndex: number;
}

export type TourPhase = 'idle' | 'flying' | 'spotlight' | 'card' | 'exiting' | 'complete';
export type TourSpeed = 1 | 1.5 | 2;

export interface SensorTourState {
  active: boolean;
  tourPhase: TourPhase;
  paused: boolean;
  speed: TourSpeed;
  stepIndex: number;
  totalSensors: number;
  phaseElapsedSec: number;
  currentSensorId: SensorId | null;
  caption: string;
}

export const TOUR_FLY_DURATION_SEC = 2.0;
export const TOUR_SPOTLIGHT_DURATION_SEC = 2.0;
export const TOUR_HOLD_DURATION_SEC = 5.0;
export const TOUR_EXIT_DURATION_SEC = 0.45;

interface SimStore {
  sim: SimulationState;
  thresholds: Thresholds;
  history: SimTelemetryPoint[];
  events: EventLogEntry[];
  toasts: ToastNotification[];
  simSpeed: 1 | 5 | 20;
  isPaused: boolean;
  isNight: boolean;
  fakeHour: number | null;
  lowGraphics: boolean;
  showLabels: boolean;
  selectedNodeId: SceneNodeId | null;
  hoveredNodeId: SceneNodeId | null;
  cameraPreset: CameraPreset;
  cameraTriggerNonce: number;
  bottomTab: BottomTab;
  archModalOpen: boolean;
  aboutModalOpen: boolean;
  autoDemo: AutoDemoState;
  sensorTour: SensorTourState;
  lastToastRuleKey: string | null;

  tick: (realDtSec: number) => void;
  setSimSpeed: (speed: 1 | 5 | 20) => void;
  togglePaused: () => void;
  toggleNight: () => void;
  setNight: (isNight: boolean) => void;
  setFakeHour: (hour: number | null) => void;
  toggleLowGraphics: () => void;
  setLowGraphics: (low: boolean) => void;
  toggleLabels: () => void;
  selectNode: (nodeId: SceneNodeId | null, flyCamera?: boolean) => void;
  setHoveredNode: (nodeId: SceneNodeId | null) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  startSensorTour: () => void;
  stopSensorTour: () => void;
  advanceTour: (dtSec: number) => void;
  onTourCameraArrived: () => void;
  toggleTourPaused: () => void;
  setTourSpeed: (speed: TourSpeed) => void;
  tourNext: () => void;
  tourPrev: () => void;
  tourJumpTo: (index: number) => void;
  setBottomTab: (tab: BottomTab) => void;
  setArchModalOpen: (open: boolean) => void;
  setAboutModalOpen: (open: boolean) => void;
  applyScenario: (scenarioId: ScenarioId) => void;
  setSeason: (season: Season) => void;
  setMode: (mode: SystemMode) => void;
  setManualGateTarget: (pct: number) => void;
  setSensorFault: (sensor: SensorId, faultMode: SensorFaultMode) => void;
  restoreAllSensorsAndComms: () => void;
  setCommLink: (up: boolean) => void;
  setEnvSliders: (patch: {
    reservoirLevel?: number;
    rainfallInflow?: number;
    ambientTemp?: number;
  }) => void;
  updateThresholds: (patch: Partial<Thresholds>) => void;
  resetThresholds: () => void;
  resetSimulation: () => void;
  startAutoDemo: () => void;
  stopAutoDemo: () => void;
  dismissToast: (id: string) => void;
}

const MAX_HISTORY = 120;
const MAX_EVENTS = 250;

function makeInitialHistory(initial: SimulationState): SimTelemetryPoint[] {
  return [
    {
      ts: initial.simTimeSec,
      timeLabel: formatSimClock(initial.simTimeSec),
      S1: initial.reportedReadings.S1,
      S2: initial.reportedReadings.S2,
      S3: initial.reportedReadings.S3,
      S4: initial.reportedReadings.S4,
      S5: initial.reportedReadings.S5,
      S6: initial.reportedReadings.S6,
      S7: initial.reportedReadings.S7,
      S8: initial.reportedReadings.S8,
      S9: initial.reportedReadings.S9,
      downstreamLevel: initial.downstreamLevel,
      flowRate: initial.flowRate,
      DO: initial.DO,
      temperature: initial.temperature,
      pH: initial.pH,
      turbidity: initial.turbidity,
      reservoirLevel: initial.reservoirLevel,
      gateOpening: initial.gateOpening,
    },
  ];
}

function makeInitialEvents(): EventLogEntry[] {
  return [
    {
      id: 'evt-init-1',
      ts: 0,
      timeLabel: '00:00:00',
      category: 'SYSTEM',
      severity: 'info',
      ruleId: 'SYSTEM_INIT',
      message: 'JalRaksha digital twin initialized (S1-S9 + control hardware online).',
    },
  ];
}

export const useSimStore = create<SimStore>((set, get) => {
  const initialSim = createInitialSimState();

  return {
    sim: initialSim,
    thresholds: { ...DEFAULT_THRESHOLDS },
    history: makeInitialHistory(initialSim),
    events: makeInitialEvents(),
    toasts: [],
    simSpeed: 1,
    isPaused: false,
    isNight: false,
    fakeHour: null,
    lowGraphics: false,
    showLabels: true,
    selectedNodeId: null,
    hoveredNodeId: null,
    cameraPreset: 'OVERVIEW',
    cameraTriggerNonce: 0,
    bottomTab: 'charts',
    archModalOpen: false,
    aboutModalOpen: false,
    autoDemo: {
      active: false,
      elapsedSec: 0,
      currentTitle: '',
      currentCaption: '',
      lastCueIndex: -1,
    },
    sensorTour: {
      active: false,
      tourPhase: 'idle',
      paused: false,
      speed: 1,
      stepIndex: 0,
      totalSensors: SENSOR_IDS.length,
      phaseElapsedSec: 0,
      currentSensorId: null,
      caption: '',
    },
    lastToastRuleKey: null,

    tick: (realDtSec) => {
      const state = get();

      // Advance Auto Demo timeline
      if (state.autoDemo.active) {
        const nextElapsed = state.autoDemo.elapsedSec + realDtSec;
        if (nextElapsed >= AUTO_DEMO_DURATION_SEC) {
          set((s) => {
            const doneEvt: EventLogEntry = {
              id: `evt-demo-end-${Date.now()}`,
              ts: s.sim.simTimeSec,
              timeLabel: formatSimClock(s.sim.simTimeSec),
              category: 'SYSTEM',
              severity: 'info',
              ruleId: 'AUTO_DEMO',
              message: '2-minute Auto Demo completed.',
            };
            return {
              autoDemo: {
                active: false,
                elapsedSec: AUTO_DEMO_DURATION_SEC,
                currentTitle: 'Demo Complete',
                currentCaption:
                  '2-minute guided demonstration finished. Explore scenarios or click any sensor!',
                lastCueIndex: AUTO_DEMO_TIMELINE.length - 1,
              },
              events: [doneEvt, ...s.events].slice(0, MAX_EVENTS),
            };
          });
        } else {
          let cueIdx = 0;
          for (let i = 0; i < AUTO_DEMO_TIMELINE.length; i++) {
            if (nextElapsed >= AUTO_DEMO_TIMELINE[i].atSec) {
              cueIdx = i;
            }
          }
          if (cueIdx !== state.autoDemo.lastCueIndex) {
            const cue = AUTO_DEMO_TIMELINE[cueIdx];
            if (cue.recoverManualToAuto) {
              get().restoreAllSensorsAndComms();
              get().setMode('AUTO');
            }
            if (cue.scenario) {
              get().applyScenario(cue.scenario);
            }
            if (cue.season) {
              get().setSeason(cue.season);
            }
            if (cue.simSpeed) {
              set({ simSpeed: cue.simSpeed });
            }
            if (typeof cue.isNight === 'boolean') {
              set({ isNight: cue.isNight });
            }
            if (cue.cameraPreset) {
              get().setCameraPreset(cue.cameraPreset);
            }
            set((s) => ({
              autoDemo: {
                ...s.autoDemo,
                elapsedSec: nextElapsed,
                currentTitle: cue.title,
                currentCaption: cue.caption,
                lastCueIndex: cueIdx,
              },
            }));
          } else {
            set((s) => ({
              autoDemo: { ...s.autoDemo, elapsedSec: nextElapsed },
            }));
          }
        }
      }

      if (get().isPaused) return;

      const latest = get();
      const simDt = realDtSec * latest.simSpeed;
      const { nextState, telemetryPoint, newEvents } = stepSimulation(
        latest.sim,
        latest.thresholds,
        simDt,
        latest.isNight
      );

      let nextToasts = latest.toasts;
      let nextToastRuleKey = latest.lastToastRuleKey;
      const alertKey = nextState.activeAlert
        ? `${nextState.lastRuleId}:${nextState.activeAlert.title}`
        : null;

      if (nextState.activeAlert && alertKey !== latest.lastToastRuleKey) {
        const toast: ToastNotification = {
          id: `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          severity: nextState.activeAlert.severity,
          title: nextState.activeAlert.title,
          message: nextState.activeAlert.message,
          ts: Date.now(),
        };
        nextToasts = [toast, ...latest.toasts].slice(0, 4);
        nextToastRuleKey = alertKey;
      } else if (!nextState.activeAlert) {
        nextToastRuleKey = null;
      }

      set({
        sim: nextState,
        history: [...latest.history, telemetryPoint].slice(-MAX_HISTORY),
        events:
          newEvents.length > 0
            ? [...newEvents.reverse(), ...latest.events].slice(0, MAX_EVENTS)
            : latest.events,
        toasts: nextToasts,
        lastToastRuleKey: nextToastRuleKey,
      });
    },

    setSimSpeed: (simSpeed) => set({ simSpeed }),

    togglePaused: () => set((s) => ({ isPaused: !s.isPaused })),

    toggleNight: () => set((s) => ({ isNight: !s.isNight })),

    setNight: (isNight) => set({ isNight }),

    setFakeHour: (fakeHour) => set({ fakeHour }),

    toggleLowGraphics: () => set((s) => ({ lowGraphics: !s.lowGraphics })),

    setLowGraphics: (lowGraphics) => set({ lowGraphics }),

    toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),

    selectNode: (nodeId, flyCamera = true) =>
      set((s) => ({
        selectedNodeId: nodeId,
        sensorTour: nodeId
          ? {
              ...s.sensorTour,
              active: false,
              tourPhase: 'idle',
              paused: false,
              currentSensorId: null,
              phaseElapsedSec: 0,
            }
          : s.sensorTour,
        cameraPreset: nodeId && flyCamera ? 'FOCUS_NODE' : s.cameraPreset,
        cameraTriggerNonce: nodeId && flyCamera ? s.cameraTriggerNonce + 1 : s.cameraTriggerNonce,
      })),

    setHoveredNode: (hoveredNodeId) => set({ hoveredNodeId }),

    setCameraPreset: (cameraPreset) => {
      if (cameraPreset === 'SENSOR_TOUR') {
        get().startSensorTour();
        return;
      }
      set((s) => ({
        cameraPreset,
        cameraTriggerNonce: s.cameraTriggerNonce + 1,
        sensorTour: {
          ...s.sensorTour,
          active: false,
          tourPhase: 'idle',
          paused: false,
          stepIndex: 0,
          phaseElapsedSec: 0,
          currentSensorId: null,
          caption: '',
        },
      }));
    },

    startSensorTour: () => {
      const visibleSensors = SENSOR_IDS.filter(
        (id) => get().thresholds.showOptionalSensors || !NODE_CATALOG[id].optional
      );
      const firstId = visibleSensors[0];
      set((s) => ({
        selectedNodeId: null,
        hoveredNodeId: null,
        cameraPreset: 'SENSOR_TOUR',
        cameraTriggerNonce: s.cameraTriggerNonce + 1,
        autoDemo: s.autoDemo.active ? { ...s.autoDemo, active: false } : s.autoDemo,
        sensorTour: {
          ...s.sensorTour,
          active: true,
          tourPhase: 'flying',
          paused: false,
          stepIndex: 0,
          totalSensors: visibleSensors.length,
          phaseElapsedSec: 0,
          currentSensorId: firstId,
          caption: NODE_CATALOG[firstId].tourCaption,
        },
      }));
    },

    stopSensorTour: () =>
      set((s) => ({
        sensorTour: {
          ...s.sensorTour,
          active: false,
          tourPhase: 'idle',
          paused: false,
          stepIndex: 0,
          phaseElapsedSec: 0,
          currentSensorId: null,
          caption: '',
        },
        cameraPreset: 'OVERVIEW',
        cameraTriggerNonce: s.cameraTriggerNonce + 1,
      })),

    onTourCameraArrived: () =>
      set((s) => {
        if (s.sensorTour.tourPhase !== 'flying') return s;
        return {
          sensorTour: {
            ...s.sensorTour,
            tourPhase: 'spotlight',
            phaseElapsedSec: 0,
          },
        };
      }),

    advanceTour: (dtSec) => {
      const s = get();
      const t = s.sensorTour;
      if (!t.active || t.paused) return;
      if (t.tourPhase === 'idle' || t.tourPhase === 'flying' || t.tourPhase === 'complete') {
        return;
      }

      const visibleSensors = SENSOR_IDS.filter(
        (id) => s.thresholds.showOptionalSensors || !NODE_CATALOG[id].optional
      );
      const nextElapsed = t.phaseElapsedSec + dtSec * t.speed;

      if (t.tourPhase === 'spotlight') {
        if (nextElapsed >= TOUR_SPOTLIGHT_DURATION_SEC) {
          set({
            sensorTour: {
              ...t,
              tourPhase: 'card',
              phaseElapsedSec: 0,
            },
          });
        } else {
          set({
            sensorTour: { ...t, phaseElapsedSec: nextElapsed },
          });
        }
        return;
      }

      if (t.tourPhase === 'card') {
        if (nextElapsed >= TOUR_HOLD_DURATION_SEC) {
          set({
            sensorTour: {
              ...t,
              tourPhase: 'exiting',
              phaseElapsedSec: 0,
            },
          });
        } else {
          set({
            sensorTour: { ...t, phaseElapsedSec: nextElapsed },
          });
        }
        return;
      }

      if (t.tourPhase === 'exiting') {
        if (nextElapsed >= TOUR_EXIT_DURATION_SEC) {
          const nextIdx = t.stepIndex + 1;
          if (nextIdx >= visibleSensors.length) {
            set({
              sensorTour: {
                ...t,
                tourPhase: 'complete',
                phaseElapsedSec: 0,
                currentSensorId: null,
              },
              cameraPreset: 'OVERVIEW',
              cameraTriggerNonce: s.cameraTriggerNonce + 1,
            });
          } else {
            const nextId = visibleSensors[nextIdx];
            set({
              sensorTour: {
                ...t,
                tourPhase: 'flying',
                stepIndex: nextIdx,
                totalSensors: visibleSensors.length,
                phaseElapsedSec: 0,
                currentSensorId: nextId,
                caption: NODE_CATALOG[nextId].tourCaption,
              },
              cameraPreset: 'SENSOR_TOUR',
              cameraTriggerNonce: s.cameraTriggerNonce + 1,
            });
          }
        } else {
          set({
            sensorTour: { ...t, phaseElapsedSec: nextElapsed },
          });
        }
      }
    },

    toggleTourPaused: () =>
      set((s) => ({
        sensorTour: { ...s.sensorTour, paused: !s.sensorTour.paused },
      })),

    setTourSpeed: (speed) =>
      set((s) => ({
        sensorTour: { ...s.sensorTour, speed },
      })),

    tourNext: () => {
      const s = get();
      const visibleSensors = SENSOR_IDS.filter(
        (id) => s.thresholds.showOptionalSensors || !NODE_CATALOG[id].optional
      );
      const nextIdx = s.sensorTour.stepIndex + 1;
      if (nextIdx >= visibleSensors.length) {
        set({
          sensorTour: {
            ...s.sensorTour,
            tourPhase: 'complete',
            paused: false,
            phaseElapsedSec: 0,
            currentSensorId: null,
          },
          cameraPreset: 'OVERVIEW',
          cameraTriggerNonce: s.cameraTriggerNonce + 1,
        });
        return;
      }
      const nextId = visibleSensors[nextIdx];
      set({
        sensorTour: {
          ...s.sensorTour,
          active: true,
          tourPhase: 'flying',
          paused: false,
          stepIndex: nextIdx,
          totalSensors: visibleSensors.length,
          phaseElapsedSec: 0,
          currentSensorId: nextId,
          caption: NODE_CATALOG[nextId].tourCaption,
        },
        cameraPreset: 'SENSOR_TOUR',
        cameraTriggerNonce: s.cameraTriggerNonce + 1,
      });
    },

    tourPrev: () => {
      const s = get();
      const visibleSensors = SENSOR_IDS.filter(
        (id) => s.thresholds.showOptionalSensors || !NODE_CATALOG[id].optional
      );
      const prevIdx = Math.max(0, s.sensorTour.stepIndex - 1);
      const prevId = visibleSensors[prevIdx];
      set({
        sensorTour: {
          ...s.sensorTour,
          active: true,
          tourPhase: 'flying',
          paused: false,
          stepIndex: prevIdx,
          totalSensors: visibleSensors.length,
          phaseElapsedSec: 0,
          currentSensorId: prevId,
          caption: NODE_CATALOG[prevId].tourCaption,
        },
        cameraPreset: 'SENSOR_TOUR',
        cameraTriggerNonce: s.cameraTriggerNonce + 1,
      });
    },

    tourJumpTo: (index) => {
      const s = get();
      const visibleSensors = SENSOR_IDS.filter(
        (id) => s.thresholds.showOptionalSensors || !NODE_CATALOG[id].optional
      );
      const clampedIdx = Math.max(0, Math.min(visibleSensors.length - 1, index));
      const targetId = visibleSensors[clampedIdx];
      set({
        sensorTour: {
          ...s.sensorTour,
          active: true,
          tourPhase: 'flying',
          paused: false,
          stepIndex: clampedIdx,
          totalSensors: visibleSensors.length,
          phaseElapsedSec: 0,
          currentSensorId: targetId,
          caption: NODE_CATALOG[targetId].tourCaption,
        },
        cameraPreset: 'SENSOR_TOUR',
        cameraTriggerNonce: s.cameraTriggerNonce + 1,
      });
    },

    setBottomTab: (bottomTab) => set({ bottomTab }),

    setArchModalOpen: (archModalOpen) => set({ archModalOpen }),

    setAboutModalOpen: (aboutModalOpen) => set({ aboutModalOpen }),

    applyScenario: (scenarioId) => {
      const preset = SCENARIOS[scenarioId];
      set((s) => {
        const nextFaults = createHealthySensorFaultMap();
        if (preset.failedSensor) {
          nextFaults[preset.failedSensor] = preset.failedSensorMode ?? 'OFFLINE';
        }

        const nextMode: SystemMode =
          s.sim.mode === 'FAIL_SAFE' && preset.commLink && !preset.failedSensor
            ? 'AUTO'
            : s.sim.mode;

        const nextReservoir =
          typeof preset.targetReservoirPct === 'number'
            ? preset.targetReservoirPct
            : scenarioId === 'NORMAL' && s.sim.reservoirLevel < 45
            ? 70
            : s.sim.reservoirLevel;

        const nextDownstream =
          scenarioId === 'RESERVOIR_LOW' ? 0.78 : s.sim.downstreamLevel;

        const evt: EventLogEntry = {
          id: `evt-sc-${Date.now()}`,
          ts: s.sim.simTimeSec,
          timeLabel: formatSimClock(s.sim.simTimeSec),
          category: 'SYSTEM',
          severity:
            scenarioId === 'FLOOD' ||
            scenarioId === 'SENSOR_FAILURE' ||
            scenarioId === 'COMMS_LOSS'
              ? 'critical'
              : scenarioId === 'DROUGHT' ||
                scenarioId === 'LOW_DO' ||
                scenarioId === 'RESERVOIR_LOW'
              ? 'warning'
              : 'info',
          ruleId: `SCENARIO_${scenarioId}`,
          message: `Scenario switched to "${preset.label}" — ${preset.description}`,
        };

        return {
          sim: {
            ...s.sim,
            scenario: scenarioId,
            mode: nextMode,
            rainfallInflow: preset.rainfallInflow,
            ambientTemp: preset.ambientTemp,
            floodStatus: preset.floodStatus,
            turbidityTarget: preset.turbidityTarget,
            phTarget: preset.phTarget,
            commLink: preset.commLink,
            sensorFaults: nextFaults,
            reservoirLevel: nextReservoir,
            downstreamLevel: nextDownstream,
          },
          events: [evt, ...s.events].slice(0, MAX_EVENTS),
        };
      });
    },

    setSeason: (season) =>
      set((s) => {
        if (s.sim.season === season) return s;
        const evt: EventLogEntry = {
          id: `evt-season-${Date.now()}`,
          ts: s.sim.simTimeSec,
          timeLabel: formatSimClock(s.sim.simTimeSec),
          category: 'SEASON',
          severity: season === 'BREEDING' ? 'warning' : 'info',
          ruleId: 'SEASON_CHANGE',
          message:
            season === 'BREEDING'
              ? 'Breeding Season activated: E-flow thresholds increased by 1.3x.'
              : 'Normal Season restored: standard E-flow thresholds active.',
        };
        return {
          sim: { ...s.sim, season },
          events: [evt, ...s.events].slice(0, MAX_EVENTS),
        };
      }),

    setMode: (mode) =>
      set((s) => {
        const anyFault = Object.values(s.sim.sensorFaults).some((f) => f !== 'OK');
        if (mode === 'AUTO' && (!s.sim.commLink || anyFault)) {
          const errToast: ToastNotification = {
            id: `toast-err-${Date.now()}`,
            severity: 'critical',
            title: 'Cannot Resume AUTO',
            message:
              'Restore failed/drifting sensors and LoRa/GSM link before resuming AUTO mode.',
            ts: Date.now(),
          };
          return {
            toasts: [errToast, ...s.toasts].slice(0, 4),
          };
        }
        const evt: EventLogEntry = {
          id: `evt-mode-${Date.now()}`,
          ts: s.sim.simTimeSec,
          timeLabel: formatSimClock(s.sim.simTimeSec),
          category: 'MODE',
          severity: mode === 'FAIL_SAFE' ? 'critical' : 'info',
          ruleId: 'OPERATOR_MODE_SWITCH',
          message: `Operator switched system mode to ${mode}.`,
        };
        return {
          sim: {
            ...s.sim,
            mode,
            manualGateTarget:
              mode === 'MANUAL' ? s.sim.gateOpening : s.sim.manualGateTarget,
          },
          events: [evt, ...s.events].slice(0, MAX_EVENTS),
        };
      }),

    setManualGateTarget: (pct) =>
      set((s) => ({
        sim: {
          ...s.sim,
          mode: 'MANUAL',
          manualGateTarget: Math.max(0, Math.min(100, pct)),
        },
      })),

    setSensorFault: (sensor, faultMode) =>
      set((s) => {
        const nextFaults = { ...s.sim.sensorFaults, [sensor]: faultMode };
        const meta = NODE_CATALOG[sensor];
        const evt: EventLogEntry = {
          id: `evt-fault-${Date.now()}`,
          ts: s.sim.simTimeSec,
          timeLabel: formatSimClock(s.sim.simTimeSec),
          category: 'FAULT',
          severity: faultMode === 'OK' ? 'info' : 'critical',
          ruleId:
            faultMode === 'OK'
              ? 'SENSOR_RESTORED'
              : faultMode === 'DRIFT'
              ? 'SENSOR_DRIFT_FAULT'
              : 'SENSOR_OFFLINE_FAULT',
          message:
            faultMode === 'OK'
              ? `${sensor} ${meta.name} restored to OK.`
              : faultMode === 'DRIFT'
              ? `${sensor} ${meta.name} injecting noisy/drifting readings -> FAIL_SAFE.`
              : `${sensor} ${meta.name} went OFFLINE -> FAIL_SAFE.`,
        };
        return {
          sim: {
            ...s.sim,
            scenario: faultMode === 'OK' ? s.sim.scenario : 'SENSOR_FAILURE',
            sensorFaults: nextFaults,
          },
          events: [evt, ...s.events].slice(0, MAX_EVENTS),
        };
      }),

    restoreAllSensorsAndComms: () =>
      set((s) => ({
        sim: {
          ...s.sim,
          commLink: true,
          sensorFaults: createHealthySensorFaultMap(),
          mode: s.sim.mode === 'FAIL_SAFE' ? 'AUTO' : s.sim.mode,
          scenario:
            s.sim.scenario === 'SENSOR_FAILURE' || s.sim.scenario === 'COMMS_LOSS'
              ? 'NORMAL'
              : s.sim.scenario,
        },
      })),

    setCommLink: (up) =>
      set((s) => {
        const evt: EventLogEntry = {
          id: `evt-comm-${Date.now()}`,
          ts: s.sim.simTimeSec,
          timeLabel: formatSimClock(s.sim.simTimeSec),
          category: 'FAULT',
          severity: up ? 'info' : 'critical',
          ruleId: up ? 'COMMS_RESTORED' : 'COMMS_LOST',
          message: up
            ? 'HW-LORA LoRa/GSM link re-established.'
            : 'HW-LORA LoRa/GSM telemetry link lost! Switching to FAIL-SAFE.',
        };
        return {
          sim: { ...s.sim, commLink: up },
          events: [evt, ...s.events].slice(0, MAX_EVENTS),
        };
      }),

    setEnvSliders: (patch) =>
      set((s) => ({
        sim: {
          ...s.sim,
          ...(patch.reservoirLevel !== undefined
            ? { reservoirLevel: patch.reservoirLevel }
            : {}),
          ...(patch.rainfallInflow !== undefined
            ? {
                rainfallInflow: patch.rainfallInflow,
                floodStatus: patch.rainfallInflow >= 3.0,
              }
            : {}),
          ...(patch.ambientTemp !== undefined ? { ambientTemp: patch.ambientTemp } : {}),
        },
      })),

    updateThresholds: (patch) =>
      set((s) => {
        const evt: EventLogEntry = {
          id: `evt-cfg-${Date.now()}`,
          ts: s.sim.simTimeSec,
          timeLabel: formatSimClock(s.sim.simTimeSec),
          category: 'SYSTEM',
          severity: 'info',
          ruleId: 'THRESHOLDS_UPDATED',
          message: `Settings updated (${Object.keys(patch).join(', ')}).`,
        };
        return {
          thresholds: { ...s.thresholds, ...patch },
          events: [evt, ...s.events].slice(0, MAX_EVENTS),
        };
      }),

    resetThresholds: () => set({ thresholds: { ...DEFAULT_THRESHOLDS } }),

    resetSimulation: () => {
      const fresh = createInitialSimState();
      set({
        sim: fresh,
        history: makeInitialHistory(fresh),
        events: makeInitialEvents(),
        toasts: [],
        lastToastRuleKey: null,
        selectedNodeId: null,
        hoveredNodeId: null,
        isPaused: false,
        simSpeed: 1,
        isNight: false,
        autoDemo: {
          active: false,
          elapsedSec: 0,
          currentTitle: '',
          currentCaption: '',
          lastCueIndex: -1,
        },
        sensorTour: {
          active: false,
          tourPhase: 'idle',
          paused: false,
          speed: 1,
          stepIndex: 0,
          totalSensors: SENSOR_IDS.length,
          phaseElapsedSec: 0,
          currentSensorId: null,
          caption: '',
        },
      });
    },

    startAutoDemo: () => {
      const fresh = createInitialSimState();
      const firstCue = AUTO_DEMO_TIMELINE[0];
      set({
        sim: fresh,
        history: makeInitialHistory(fresh),
        toasts: [],
        lastToastRuleKey: null,
        selectedNodeId: null,
        isPaused: false,
        simSpeed: firstCue.simSpeed ?? 5,
        isNight: false,
        cameraPreset: firstCue.cameraPreset ?? 'OVERVIEW',
        cameraTriggerNonce: get().cameraTriggerNonce + 1,
        sensorTour: {
          active: false,
          tourPhase: 'idle',
          paused: false,
          speed: 1,
          stepIndex: 0,
          totalSensors: SENSOR_IDS.length,
          phaseElapsedSec: 0,
          currentSensorId: null,
          caption: '',
        },
        autoDemo: {
          active: true,
          elapsedSec: 0,
          currentTitle: firstCue.title,
          currentCaption: firstCue.caption,
          lastCueIndex: 0,
        },
        events: [
          {
            id: `evt-demo-start-${Date.now()}`,
            ts: 0,
            timeLabel: '00:00:00',
            category: 'SYSTEM',
            severity: 'info',
            ruleId: 'AUTO_DEMO_START',
            message: 'Started 2-minute guided Auto Demo presentation.',
          },
          ...makeInitialEvents(),
        ],
      });
    },

    stopAutoDemo: () =>
      set((s) => ({
        autoDemo: { ...s.autoDemo, active: false },
      })),

    dismissToast: (id) =>
      set((s) => ({
        toasts: s.toasts.filter((t) => t.id !== id),
      })),
  };
});

useSimStore.subscribe((state, prevState) => {
  if (state.sensorTour !== prevState.sensorTour) {
    const t = state.sensorTour;
    useTourStore.setState({
      active: t.active,
      tourPhase: t.tourPhase,
      paused: t.paused,
      speed: t.speed,
      stepIndex: t.stepIndex,
      totalSensors: t.totalSensors,
      phaseElapsedSec: t.phaseElapsedSec,
      currentSensorId: t.currentSensorId,
      caption: t.caption,
    });
  }
});
