import { create } from 'zustand';
import { NODE_CATALOG, SENSOR_IDS, SensorId } from '../engine/sensorCatalog';

export type TourPhase = 'idle' | 'flying' | 'spotlight' | 'card' | 'exiting' | 'complete';
export type TourSpeed = 1 | 1.5 | 2;

export const TOUR_FLY_DURATION_SEC = 2.0;
export const TOUR_SPOTLIGHT_DURATION_SEC = 2.0;
export const TOUR_HOLD_DURATION_SEC = 5.0;
export const TOUR_EXIT_DURATION_SEC = 0.45;

export interface TourStore {
  active: boolean;
  tourPhase: TourPhase;
  paused: boolean;
  speed: TourSpeed;
  stepIndex: number;
  totalSensors: number;
  phaseElapsedSec: number;
  currentSensorId: SensorId | null;
  caption: string;

  startTour: (showOptionalSensors?: boolean) => void;
  stopTour: () => void;
  onCameraArrived: () => void;
  advance: (dtSec: number, showOptionalSensors?: boolean) => 'none' | 'next' | 'complete';
  togglePaused: () => void;
  setSpeed: (speed: TourSpeed) => void;
  next: (showOptionalSensors?: boolean) => 'next' | 'complete';
  prev: (showOptionalSensors?: boolean) => void;
  jumpTo: (index: number, showOptionalSensors?: boolean) => void;
}

function getVisibleSensors(showOptional: boolean): SensorId[] {
  return SENSOR_IDS.filter((id) => showOptional || !NODE_CATALOG[id].optional);
}

export const useTourStore = create<TourStore>((set, get) => ({
  active: false,
  tourPhase: 'idle',
  paused: false,
  speed: 1,
  stepIndex: 0,
  totalSensors: SENSOR_IDS.length,
  phaseElapsedSec: 0,
  currentSensorId: null,
  caption: '',

  startTour: (showOptional = true) => {
    const visible = getVisibleSensors(showOptional);
    const first = visible[0];
    set({
      active: true,
      tourPhase: 'flying',
      paused: false,
      stepIndex: 0,
      totalSensors: visible.length,
      phaseElapsedSec: 0,
      currentSensorId: first,
      caption: NODE_CATALOG[first].tourCaption,
    });
  },

  stopTour: () =>
    set({
      active: false,
      tourPhase: 'idle',
      paused: false,
      stepIndex: 0,
      phaseElapsedSec: 0,
      currentSensorId: null,
      caption: '',
    }),

  onCameraArrived: () =>
    set((s) => (s.tourPhase === 'flying' ? { tourPhase: 'spotlight', phaseElapsedSec: 0 } : s)),

  advance: (dtSec, showOptional = true) => {
    const s = get();
    if (!s.active || s.paused) return 'none';
    if (s.tourPhase === 'idle' || s.tourPhase === 'flying' || s.tourPhase === 'complete') {
      return 'none';
    }

    const nextElapsed = s.phaseElapsedSec + dtSec * s.speed;

    if (s.tourPhase === 'spotlight') {
      if (nextElapsed >= TOUR_SPOTLIGHT_DURATION_SEC) {
        set({ tourPhase: 'card', phaseElapsedSec: 0 });
      } else {
        set({ phaseElapsedSec: nextElapsed });
      }
      return 'none';
    }

    if (s.tourPhase === 'card') {
      if (nextElapsed >= TOUR_HOLD_DURATION_SEC) {
        set({ tourPhase: 'exiting', phaseElapsedSec: 0 });
      } else {
        set({ phaseElapsedSec: nextElapsed });
      }
      return 'none';
    }

    if (s.tourPhase === 'exiting') {
      if (nextElapsed >= TOUR_EXIT_DURATION_SEC) {
        const visible = getVisibleSensors(showOptional);
        const nextIdx = s.stepIndex + 1;
        if (nextIdx >= visible.length) {
          set({
            tourPhase: 'complete',
            phaseElapsedSec: 0,
            currentSensorId: null,
          });
          return 'complete';
        }
        const nextId = visible[nextIdx];
        set({
          tourPhase: 'flying',
          stepIndex: nextIdx,
          totalSensors: visible.length,
          phaseElapsedSec: 0,
          currentSensorId: nextId,
          caption: NODE_CATALOG[nextId].tourCaption,
        });
        return 'next';
      }
      set({ phaseElapsedSec: nextElapsed });
    }
    return 'none';
  },

  togglePaused: () => set((s) => ({ paused: !s.paused })),

  setSpeed: (speed) => set({ speed }),

  next: (showOptional = true) => {
    const s = get();
    const visible = getVisibleSensors(showOptional);
    const nextIdx = s.stepIndex + 1;
    if (nextIdx >= visible.length) {
      set({
        tourPhase: 'complete',
        paused: false,
        phaseElapsedSec: 0,
        currentSensorId: null,
      });
      return 'complete';
    }
    const nextId = visible[nextIdx];
    set({
      active: true,
      tourPhase: 'flying',
      paused: false,
      stepIndex: nextIdx,
      totalSensors: visible.length,
      phaseElapsedSec: 0,
      currentSensorId: nextId,
      caption: NODE_CATALOG[nextId].tourCaption,
    });
    return 'next';
  },

  prev: (showOptional = true) => {
    const s = get();
    const visible = getVisibleSensors(showOptional);
    const prevIdx = Math.max(0, s.stepIndex - 1);
    const prevId = visible[prevIdx];
    set({
      active: true,
      tourPhase: 'flying',
      paused: false,
      stepIndex: prevIdx,
      totalSensors: visible.length,
      phaseElapsedSec: 0,
      currentSensorId: prevId,
      caption: NODE_CATALOG[prevId].tourCaption,
    });
  },

  jumpTo: (index, showOptional = true) => {
    const visible = getVisibleSensors(showOptional);
    const clamped = Math.max(0, Math.min(visible.length - 1, index));
    const targetId = visible[clamped];
    set({
      active: true,
      tourPhase: 'flying',
      paused: false,
      stepIndex: clamped,
      totalSensors: visible.length,
      phaseElapsedSec: 0,
      currentSensorId: targetId,
      caption: NODE_CATALOG[targetId].tourCaption,
    });
  },
}));
