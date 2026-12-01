import { beforeEach, describe, expect, it } from 'vitest';
import { useSimStore } from './useSimStore';

describe('Sensor Tour State Machine (TourController)', () => {
  beforeEach(() => {
    useSimStore.getState().resetSimulation();
  });

  it('starts in flying phase and never reveals card until camera arrival callback fires', () => {
    const store = useSimStore.getState();
    store.startSensorTour();

    expect(useSimStore.getState().sensorTour.tourPhase).toBe('flying');
    expect(useSimStore.getState().sensorTour.currentSensorId).toBe('S1');

    // Advancing time while still flying must NOT jump straight to spotlight or card
    store.advanceTour(5.0);
    expect(useSimStore.getState().sensorTour.tourPhase).toBe('flying');

    // Camera arrival triggers spotlight first, NOT card
    store.onTourCameraArrived();
    expect(useSimStore.getState().sensorTour.tourPhase).toBe('spotlight');

    // After 2s spotlight -> card reveal
    store.advanceTour(2.1);
    expect(useSimStore.getState().sensorTour.tourPhase).toBe('card');
  });

  it('Pause freezes hold timer and Next/Jump cancels cleanly to flying on target sensor', () => {
    const store = useSimStore.getState();
    store.startSensorTour();
    store.onTourCameraArrived();
    store.advanceTour(2.1);
    expect(useSimStore.getState().sensorTour.tourPhase).toBe('card');

    // Pause holds card on screen
    store.toggleTourPaused();
    store.advanceTour(10.0);
    expect(useSimStore.getState().sensorTour.tourPhase).toBe('card');

    // Next cancels cleanly into flying for S2
    store.tourNext();
    expect(useSimStore.getState().sensorTour.tourPhase).toBe('flying');
    expect(useSimStore.getState().sensorTour.currentSensorId).toBe('S2');
    expect(useSimStore.getState().sensorTour.paused).toBe(false);

    // Jump to dot index 4 (S5) starts from Step 1 flying
    store.tourJumpTo(4);
    expect(useSimStore.getState().sensorTour.tourPhase).toBe('flying');
    expect(useSimStore.getState().sensorTour.currentSensorId).toBe('S5');
  });

  it('completes after last sensor and returns camera to Overview', () => {
    const store = useSimStore.getState();
    store.startSensorTour();
    store.tourJumpTo(8); // S9
    store.onTourCameraArrived();
    store.advanceTour(2.1); // card
    store.advanceTour(5.1); // exiting
    expect(useSimStore.getState().sensorTour.tourPhase).toBe('exiting');

    store.advanceTour(0.5); // complete
    expect(useSimStore.getState().sensorTour.tourPhase).toBe('complete');
    expect(useSimStore.getState().cameraPreset).toBe('OVERVIEW');
  });
});
