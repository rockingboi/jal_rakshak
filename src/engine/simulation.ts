/**
 * JalRaksha Physics-Lite River & Dam Simulation Engine
 */

import {
  DecisionOutput,
  RuleId,
  applyGateRateLimit,
  clamp,
  evaluateDecision,
} from './decisionEngine';
import { SensorId } from './sensorCatalog';
import {
  ScenarioId,
  Season,
  SensorFaultMap,
  SystemMode,
  Thresholds,
  createHealthySensorFaultMap,
} from './thresholds';

export interface SimTelemetryPoint {
  ts: number;
  timeLabel: string;
  S1: number; // Reservoir %
  S2: number; // Downstream level m
  S3: number; // Flow rate m3/s
  S4: number; // DO mg/L
  S5: number; // Temperature C
  S6: number; // pH
  S7: number; // Turbidity NTU
  S8: number; // Gate feedback %
  S9: number; // Rain rate mm/h
  downstreamLevel: number;
  flowRate: number;
  DO: number;
  temperature: number;
  pH: number;
  turbidity: number;
  reservoirLevel: number;
  gateOpening: number;
}

export interface EventLogEntry {
  id: string;
  ts: number;
  timeLabel: string;
  category: 'GATE' | 'ALERT' | 'MODE' | 'SEASON' | 'FAULT' | 'SYSTEM';
  severity: 'info' | 'warning' | 'critical';
  ruleId: string;
  message: string;
}

export interface SimulationState {
  simTimeSec: number;
  lastUpdatedWallMs: number;
  reservoirLevel: number;
  downstreamLevel: number;
  flowRate: number;
  DO: number;
  temperature: number;
  pH: number;
  turbidity: number;
  gateOpening: number;
  gateFeedbackPct: number;
  rainRateMmH: number;
  targetGateOpening: number;
  manualGateTarget: number;
  mode: SystemMode;
  season: Season;
  scenario: ScenarioId;
  floodStatus: boolean;
  sensorFaults: SensorFaultMap;
  reportedReadings: Record<SensorId, number>;
  commLink: boolean;
  batteryLevel: number;
  solarInput: number;
  relayActive: boolean;
  relayClicks: number;
  rainfallInflow: number;
  ambientTemp: number;
  turbidityTarget: number;
  phTarget: number;
  fishHealthIndex: number;
  eflowCompliancePct: number;
  compliantTicks: number;
  totalTicks: number;
  waterReleasedM3: number;
  lastRuleId: RuleId;
  lastReason: string;
  activeAlert: DecisionOutput['alert'];
}

export function createInitialSimState(): SimulationState {
  return {
    simTimeSec: 0,
    lastUpdatedWallMs: Date.now(),
    reservoirLevel: 72.0,
    downstreamLevel: 1.65,
    flowRate: 24.5,
    DO: 7.2,
    temperature: 24.0,
    pH: 7.3,
    turbidity: 12.0,
    gateOpening: 0.0,
    gateFeedbackPct: 0.0,
    rainRateMmH: 4.5,
    targetGateOpening: 0.0,
    manualGateTarget: 35.0,
    mode: 'AUTO',
    season: 'NORMAL',
    scenario: 'NORMAL',
    floodStatus: false,
    sensorFaults: createHealthySensorFaultMap(),
    reportedReadings: {
      S1: 72.0,
      S2: 1.65,
      S3: 24.5,
      S4: 7.2,
      S5: 24.0,
      S6: 7.3,
      S7: 12.0,
      S8: 0.0,
      S9: 4.5,
    },
    commLink: true,
    batteryLevel: 91.0,
    solarInput: 18.4,
    relayActive: false,
    relayClicks: 0,
    rainfallInflow: 1.0,
    ambientTemp: 24.0,
    turbidityTarget: 12.0,
    phTarget: 7.3,
    fishHealthIndex: 94,
    eflowCompliancePct: 100,
    compliantTicks: 1,
    totalTicks: 1,
    waterReleasedM3: 0,
    lastRuleId: 'RULE_5_NORMAL_GRADUAL_CLOSE',
    lastReason:
      'S2 Downstream Water Level Sensor (1.65m), S3 Water Flow Rate Sensor (24.5 m³/s) & S4 Dissolved Oxygen (DO) Sensor (7.2 mg/L) optimal -> gate closed at 0%.',
    activeAlert: null,
  };
}

export function formatSimClock(simTimeSec: number): string {
  const total = Math.floor(simTimeSec);
  const hrs = Math.floor(total / 3600) % 24;
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export interface StepResult {
  nextState: SimulationState;
  telemetryPoint: SimTelemetryPoint;
  newEvents: EventLogEntry[];
}

let _eventSeq = 1;
function makeEvent(
  ts: number,
  category: EventLogEntry['category'],
  severity: EventLogEntry['severity'],
  ruleId: string,
  message: string
): EventLogEntry {
  return {
    id: `evt-${Date.now()}-${_eventSeq++}`,
    ts,
    timeLabel: formatSimClock(ts),
    category,
    severity,
    ruleId,
    message,
  };
}

export function stepSimulation(
  prev: SimulationState,
  thresholds: Thresholds,
  dtSeconds: number,
  isNight: boolean,
  randomFn: () => number = Math.random
): StepResult {
  const dt = clamp(dtSeconds, 0.05, 5.0);
  const nextTime = prev.simTimeSec + dt;
  const noise = (amp: number) => (randomFn() - 0.5) * 2 * amp;
  const events: EventLogEntry[] = [];

  // 1. Evaluate Decision Engine
  const decision = evaluateDecision({
    reservoirLevel: prev.reservoirLevel,
    downstreamLevel: prev.downstreamLevel,
    flowRate: prev.flowRate,
    DO: prev.DO,
    temperature: prev.temperature,
    pH: prev.pH,
    turbidity: prev.turbidity,
    gateOpening: prev.gateOpening,
    rainRateMmH: prev.rainRateMmH,
    manualGateTarget: prev.manualGateTarget,
    mode: prev.mode,
    season: prev.season,
    floodStatus: prev.floodStatus,
    sensorFaults: prev.sensorFaults,
    reportedReadings: prev.reportedReadings,
    commLink: prev.commLink,
    thresholds,
  });

  // 2. Smoothly move gate (rate-limited; frozen in FAIL_SAFE)
  const nextGateOpening =
    decision.nextMode === 'FAIL_SAFE'
      ? prev.gateOpening
      : applyGateRateLimit(
          prev.gateOpening,
          decision.targetGateOpening,
          thresholds.maxGateSpeedPctPerSec,
          dt
        );

  const isMoving = Math.abs(nextGateOpening - prev.gateOpening) > 0.05;
  const relaySwitched = isMoving !== prev.relayActive;

  if (decision.nextMode !== prev.mode) {
    events.push(
      makeEvent(
        nextTime,
        'MODE',
        decision.nextMode === 'FAIL_SAFE' ? 'critical' : 'info',
        decision.ruleId,
        `Mode changed: ${prev.mode} -> ${decision.nextMode}. ${decision.reason}`
      )
    );
  }
  if (decision.ruleId !== prev.lastRuleId) {
    events.push(
      makeEvent(
        nextTime,
        decision.alert ? 'ALERT' : 'GATE',
        decision.alert?.severity ?? 'info',
        decision.ruleId,
        decision.reason
      )
    );
  }

  // 3. Hydraulic physics-lite integration
  const headFactor = 0.35 + (prev.reservoirLevel / 100) * 0.8;
  const gateReleaseFlow = (nextGateOpening / 100) * 52.0 * headFactor;
  const naturalRunoffFlow = prev.rainfallInflow * 22.0;
  const targetFlow = gateReleaseFlow + naturalRunoffFlow + noise(0.35);
  const flowRate = clamp(
    prev.flowRate + (targetFlow - prev.flowRate) * clamp(dt * 0.85, 0, 1),
    0.5,
    140.0
  );

  const reservoirInflowPctPerSec = prev.rainfallInflow * 0.24;
  const reservoirOutflowPctPerSec = (gateReleaseFlow / 52.0) * 0.52 + 0.04;
  let reservoirLevel = clamp(
    prev.reservoirLevel + (reservoirInflowPctPerSec - reservoirOutflowPctPerSec) * dt + noise(0.03),
    5.0,
    99.5
  );
  if (prev.scenario === 'RESERVOIR_LOW' && reservoirLevel > 28.5) {
    reservoirLevel = clamp(prev.reservoirLevel - 1.2 * dt, 18.0, 99.5);
  }

  const evapFactor = isNight ? 0.03 : Math.max(0.06, (prev.temperature - 15) * 0.006);
  const extractionLoss = (prev.rainfallInflow < 0.3 ? 0.24 : 0.1) + evapFactor;
  const equilibriumLevel = clamp(
    0.35 + (flowRate / 22.0) * 1.15 - extractionLoss + (prev.floodStatus ? 1.45 : 0),
    0.25,
    4.3
  );
  const downstreamLevel = clamp(
    prev.downstreamLevel +
      (equilibriumLevel - prev.downstreamLevel) * clamp(dt * 0.55, 0, 1) +
      noise(0.012),
    0.22,
    4.4
  );

  const diurnalTempTarget =
    prev.ambientTemp + (isNight ? -1.8 : 0.0) + Math.sin(nextTime * 0.04) * 0.45;
  const temperature = clamp(
    prev.temperature +
      (diurnalTempTarget - prev.temperature) * clamp(dt * 0.35, 0, 1) +
      noise(0.05),
    10.0,
    43.0
  );

  const aerationGain = Math.min(4.2, (flowRate / 22.0) * 2.15);
  const tempPenalty = Math.max(0, (temperature - 22.0) * 0.22);
  const stagnationPenalty = downstreamLevel < 1.0 ? (1.0 - downstreamLevel) * 1.6 : 0;
  const targetDO = clamp(6.6 + aerationGain - tempPenalty - stagnationPenalty, 1.5, 11.5);
  const DO = clamp(
    prev.DO + (targetDO - prev.DO) * clamp(dt * 0.45, 0, 1) + noise(0.04),
    1.2,
    12.0
  );

  const floodTurbBoost = prev.floodStatus ? 10 : 0;
  const gateStirBoost = (nextGateOpening / 100) * 6;
  const targetTurb = prev.turbidityTarget + floodTurbBoost + gateStirBoost;
  const turbidity = clamp(
    prev.turbidity + (targetTurb - prev.turbidity) * clamp(dt * 0.3, 0, 1) + noise(0.3),
    2.0,
    120.0
  );

  const pH = clamp(
    prev.pH + (prev.phTarget - prev.pH) * clamp(dt * 0.25, 0, 1) + noise(0.015),
    5.2,
    9.5
  );

  const targetRainMmH =
    prev.rainfallInflow <= 0.25
      ? 0.0
      : prev.rainfallInflow < 1.5
      ? prev.rainfallInflow * 4.5
      : prev.rainfallInflow * 19.5;
  const rainRateMmH = clamp(
    prev.rainRateMmH + (targetRainMmH - prev.rainRateMmH) * clamp(dt * 0.6, 0, 1) + noise(0.4),
    0,
    110
  );

  const gateFeedbackPct = clamp(nextGateOpening + noise(0.15), 0, 100);

  const solarTarget = isNight ? 0.2 : 17.5 + noise(0.8);
  const solarInput = clamp(
    prev.solarInput + (solarTarget - prev.solarInput) * clamp(dt * 0.6, 0, 1),
    0,
    24
  );
  const motorDraw = isMoving ? 0.12 : 0.02;
  const batteryDelta = (solarInput > 6 ? 0.08 : -0.05 - motorDraw) * dt;
  const batteryLevel = clamp(prev.batteryLevel + batteryDelta, 15, 100);

  const baseReported: Record<SensorId, number> = {
    S1: Number(reservoirLevel.toFixed(1)),
    S2: Number(downstreamLevel.toFixed(2)),
    S3: Number(flowRate.toFixed(1)),
    S4: Number(DO.toFixed(2)),
    S5: Number(temperature.toFixed(1)),
    S6: Number(pH.toFixed(2)),
    S7: Number(turbidity.toFixed(1)),
    S8: Number(gateFeedbackPct.toFixed(1)),
    S9: Number(rainRateMmH.toFixed(1)),
  };

  const driftScale: Record<SensorId, number> = {
    S1: 28,
    S2: 1.8,
    S3: 26,
    S4: 4.5,
    S5: 14,
    S6: 3.4,
    S7: 55,
    S8: 25,
    S9: 40,
  };

  const reportedReadings = { ...baseReported };
  (Object.keys(prev.sensorFaults) as SensorId[]).forEach((id) => {
    if (prev.sensorFaults[id] === 'DRIFT') {
      const spike = Math.sin(nextTime * 7.3) * driftScale[id] + noise(driftScale[id] * 0.65);
      reportedReadings[id] = Number((baseReported[id] + spike).toFixed(2));
    }
  });

  const eff = decision.effectiveThresholds;
  const levelScore = clamp((downstreamLevel / eff.minDownstreamLevel) * 40, 0, 40);
  const doScore = clamp((DO / eff.minDO) * 45, 0, 45);
  const qualityScore =
    (pH >= thresholds.phMin && pH <= thresholds.phMax ? 8 : 2) +
    (turbidity <= thresholds.turbidityMax ? 7 : 2);
  const fishHealthIndex = Math.round(clamp(levelScore + doScore + qualityScore, 5, 100));

  const isCompliant =
    downstreamLevel >= eff.minDownstreamLevel && DO >= eff.minDO && flowRate >= eff.minFlowRate;
  const totalTicks = prev.totalTicks + 1;
  const compliantTicks = prev.compliantTicks + (isCompliant ? 1 : 0);
  const eflowCompliancePct = Math.round((compliantTicks / totalTicks) * 100);
  const waterReleasedM3 = Number((prev.waterReleasedM3 + gateReleaseFlow * dt).toFixed(1));

  const nextState: SimulationState = {
    ...prev,
    simTimeSec: nextTime,
    lastUpdatedWallMs: Date.now(),
    reservoirLevel: Number(reservoirLevel.toFixed(2)),
    downstreamLevel: Number(downstreamLevel.toFixed(3)),
    flowRate: Number(flowRate.toFixed(2)),
    DO: Number(DO.toFixed(2)),
    temperature: Number(temperature.toFixed(2)),
    pH: Number(pH.toFixed(2)),
    turbidity: Number(turbidity.toFixed(1)),
    gateOpening: Number(nextGateOpening.toFixed(1)),
    gateFeedbackPct: Number(gateFeedbackPct.toFixed(1)),
    rainRateMmH: Number(rainRateMmH.toFixed(1)),
    targetGateOpening: decision.targetGateOpening,
    mode: decision.nextMode,
    reportedReadings,
    batteryLevel: Number(batteryLevel.toFixed(1)),
    solarInput: Number(solarInput.toFixed(1)),
    relayActive: isMoving,
    relayClicks: prev.relayClicks + (relaySwitched ? 1 : 0),
    fishHealthIndex,
    eflowCompliancePct,
    compliantTicks,
    totalTicks,
    waterReleasedM3,
    lastRuleId: decision.ruleId,
    lastReason: decision.reason,
    activeAlert: decision.alert,
  };

  const telemetryPoint: SimTelemetryPoint = {
    ts: nextTime,
    timeLabel: formatSimClock(nextTime),
    S1: reportedReadings.S1,
    S2: reportedReadings.S2,
    S3: reportedReadings.S3,
    S4: reportedReadings.S4,
    S5: reportedReadings.S5,
    S6: reportedReadings.S6,
    S7: reportedReadings.S7,
    S8: reportedReadings.S8,
    S9: reportedReadings.S9,
    downstreamLevel: nextState.downstreamLevel,
    flowRate: nextState.flowRate,
    DO: nextState.DO,
    temperature: nextState.temperature,
    pH: nextState.pH,
    turbidity: nextState.turbidity,
    reservoirLevel: nextState.reservoirLevel,
    gateOpening: nextState.gateOpening,
  };

  return {
    nextState,
    telemetryPoint,
    newEvents: events,
  };
}
