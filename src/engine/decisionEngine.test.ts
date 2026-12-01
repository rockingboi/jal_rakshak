import { describe, expect, it } from 'vitest';
import {
  DecisionInput,
  applyGateRateLimit,
  evaluateDecision,
} from './decisionEngine';
import { SimulationState, createInitialSimState, stepSimulation } from './simulation';
import { DEFAULT_THRESHOLDS, createHealthySensorFaultMap } from './thresholds';

function makeInput(overrides: Partial<DecisionInput> = {}): DecisionInput {
  return {
    reservoirLevel: 70,
    downstreamLevel: 1.6,
    flowRate: 24,
    DO: 7.0,
    temperature: 24,
    pH: 7.3,
    turbidity: 12,
    gateOpening: 0,
    rainRateMmH: 4,
    manualGateTarget: 50,
    mode: 'AUTO',
    season: 'NORMAL',
    floodStatus: false,
    sensorFaults: createHealthySensorFaultMap(),
    commLink: true,
    thresholds: { ...DEFAULT_THRESHOLDS },
    ...overrides,
  };
}

describe('JalRaksha Decision Engine — Priority Rules & Sensor Validation', () => {
  it('Rule 1: Offline sensor (S4) switches to FAIL_SAFE, freezes gate, and names S4', () => {
    const out = evaluateDecision(
      makeInput({
        gateOpening: 42,
        downstreamLevel: 0.5,
        sensorFaults: { ...createHealthySensorFaultMap(), S4: 'OFFLINE' },
      })
    );
    expect(out.nextMode).toBe('FAIL_SAFE');
    expect(out.ruleId).toBe('RULE_1_FAIL_SAFE');
    expect(out.targetGateOpening).toBe(42);
    expect(out.reason).toContain('S4 Dissolved Oxygen');
    expect(out.alert?.severity).toBe('critical');
  });

  it('Rule 1: Noisy/drifting sensor (S6) triggers data-validation FAIL_SAFE', () => {
    const out = evaluateDecision(
      makeInput({
        gateOpening: 20,
        sensorFaults: { ...createHealthySensorFaultMap(), S6: 'DRIFT' },
      })
    );
    expect(out.nextMode).toBe('FAIL_SAFE');
    expect(out.ruleId).toBe('RULE_1_FAIL_SAFE');
    expect(out.reason).toContain('S6 pH Sensor');
    expect(out.reason).toContain('noisy/drifting');
  });

  it('Rule 1: Communication loss overrides all other rules and freezes gate', () => {
    const out = evaluateDecision(
      makeInput({
        gateOpening: 28,
        floodStatus: true,
        commLink: false,
      })
    );
    expect(out.nextMode).toBe('FAIL_SAFE');
    expect(out.ruleId).toBe('RULE_1_FAIL_SAFE');
    expect(out.targetGateOpening).toBe(28);
    expect(out.reason).toContain('HW-LORA');
  });

  it('Rule 2: Flood warning overrides low DO / reservoir rules and closes gate', () => {
    const out = evaluateDecision(
      makeInput({
        downstreamLevel: 3.4,
        DO: 3.2,
        reservoirLevel: 25,
        floodStatus: true,
      })
    );
    expect(out.ruleId).toBe('RULE_2_FLOOD_PROTOCOL');
    expect(out.targetGateOpening).toBe(0);
    expect(out.reason).toContain('S2');
  });

  it('Rule 3: S1 Reservoir <= safe minimum closes gate even when downstream is dry', () => {
    const out = evaluateDecision(
      makeInput({
        reservoirLevel: 28,
        downstreamLevel: 0.5,
        DO: 3.1,
        flowRate: 4.0,
      })
    );
    expect(out.ruleId).toBe('RULE_3_RESERVOIR_SAFE_MIN');
    expect(out.targetGateOpening).toBe(0);
    expect(out.reason).toContain('S1 Reservoir Water Level Sensor');
  });

  it('Rule 4: Low DO (S4) or low level (S2) triggers proportional gate opening quoting sensor IDs', () => {
    const out = evaluateDecision(
      makeInput({
        DO: 4.1,
        downstreamLevel: 1.4,
        flowRate: 20,
      })
    );
    expect(out.ruleId).toBe('RULE_4_EFLOW_PROPORTIONAL');
    expect(out.targetGateOpening).toBeGreaterThanOrEqual(10);
    expect(out.reason).toContain('S4 Dissolved Oxygen');
  });

  it('Rule 4: Breeding season raises thresholds (DO min 5.0 -> 6.5 mg/L)', () => {
    const normalOut = evaluateDecision(
      makeInput({ DO: 5.8, downstreamLevel: 1.6, flowRate: 24, season: 'NORMAL' })
    );
    expect(normalOut.ruleId).toBe('RULE_5_NORMAL_GRADUAL_CLOSE');

    const breedingOut = evaluateDecision(
      makeInput({ DO: 5.8, downstreamLevel: 1.6, flowRate: 24, season: 'BREEDING' })
    );
    expect(breedingOut.ruleId).toBe('RULE_4_EFLOW_PROPORTIONAL');
    expect(breedingOut.effectiveThresholds.minDO).toBeCloseTo(6.5, 1);
  });

  it('Rule 5: Hysteresis holds gate inside deadband and closes gradually above deadband', () => {
    const insideBand = evaluateDecision(
      makeInput({
        downstreamLevel: 1.24,
        DO: 5.1,
        flowRate: 19.0,
        gateOpening: 35,
      })
    );
    expect(insideBand.ruleId).toBe('RULE_5_NORMAL_HYSTERESIS_HOLD');
    expect(insideBand.targetGateOpening).toBe(35);

    const wellAbove = evaluateDecision(
      makeInput({
        downstreamLevel: 1.8,
        DO: 7.4,
        flowRate: 25.0,
        gateOpening: 35,
      })
    );
    expect(wellAbove.ruleId).toBe('RULE_5_NORMAL_GRADUAL_CLOSE');
    expect(wellAbove.targetGateOpening).toBeLessThan(35);
  });

  it('Manual override holds operator target when hardware and safety rules allow', () => {
    const out = evaluateDecision(
      makeInput({
        mode: 'MANUAL',
        manualGateTarget: 64,
        reservoirLevel: 75,
      })
    );
    expect(out.nextMode).toBe('MANUAL');
    expect(out.ruleId).toBe('MANUAL_OVERRIDE');
    expect(out.targetGateOpening).toBe(64);
  });

  it('Gate rate limiter smoothly caps travel speed per tick', () => {
    expect(applyGateRateLimit(10, 80, 10, 1)).toBe(20);
    expect(applyGateRateLimit(50, 0, 8, 1)).toBe(42);
  });
});

describe('JalRaksha Physics-Lite Simulation Integration', () => {
  it('Drought drops S2/S4 and opens gate proportionally', () => {
    let state: SimulationState = {
      ...createInitialSimState(),
      scenario: 'DROUGHT',
      rainfallInflow: 0.12,
      ambientTemp: 33.5,
    };

    for (let i = 0; i < 20; i++) {
      state = stepSimulation(state, DEFAULT_THRESHOLDS, 1.0, false, () => 0.5).nextState;
    }

    expect(state.gateOpening).toBeGreaterThan(0);
    expect(state.mode).toBe('AUTO');
  });

  it('Reservoir Low refuses release even when downstream is dry', () => {
    let state: SimulationState = {
      ...createInitialSimState(),
      scenario: 'RESERVOIR_LOW',
      reservoirLevel: 24,
      downstreamLevel: 0.65,
      DO: 3.5,
      flowRate: 6.0,
      rainfallInflow: 0.1,
    };

    for (let i = 0; i < 6; i++) {
      state = stepSimulation(state, DEFAULT_THRESHOLDS, 1.0, false, () => 0.5).nextState;
    }

    expect(state.gateOpening).toBe(0);
    expect(state.lastRuleId).toBe('RULE_3_RESERVOIR_SAFE_MIN');
  });
});
