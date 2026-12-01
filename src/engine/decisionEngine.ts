/**
 * JalRaksha Rule-Based Decision Engine (Pure Module)
 * -------------------------------------------------
 * Evaluates incoming telemetry every tick in a STRICT PRIORITY ORDER:
 *   1. FAIL-SAFE: Any sensor offline/drifting OR comm link lost -> freeze gate, alert.
 *   2. FLOOD PROTOCOL: Flood active or S2 level >= floodLevel -> close gate, alert.
 *   3. RESERVOIR PROTECTION: S1 reservoir <= safe min -> refuse release, close gate, alert.
 *   4. E-FLOW DEFICIT (AUTO): S2 Level < min OR S4 DO < min OR S3 Flow < min -> proportional open.
 *   5. NORMAL / HYSTERESIS: Gradually close once all metrics exceed threshold + hysteresis band.
 *
 * Every decision quotes exact sensor IDs and names (S1-S9) for full viva explainability.
 */

import { NODE_CATALOG, SENSOR_IDS, SensorId } from './sensorCatalog';
import {
  EffectiveThresholds,
  Season,
  SensorFaultMap,
  SystemMode,
  Thresholds,
  getEffectiveThresholds,
} from './thresholds';

export type RuleId =
  | 'RULE_1_FAIL_SAFE'
  | 'RULE_2_FLOOD_PROTOCOL'
  | 'RULE_3_RESERVOIR_SAFE_MIN'
  | 'RULE_4_EFLOW_PROPORTIONAL'
  | 'RULE_5_NORMAL_HYSTERESIS_HOLD'
  | 'RULE_5_NORMAL_GRADUAL_CLOSE'
  | 'MANUAL_OVERRIDE';

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface DecisionInput {
  reservoirLevel: number;
  downstreamLevel: number;
  flowRate: number;
  DO: number;
  temperature: number;
  pH: number;
  turbidity: number;
  gateOpening: number;
  rainRateMmH: number;
  manualGateTarget: number;
  mode: SystemMode;
  season: Season;
  floodStatus: boolean;
  sensorFaults: SensorFaultMap;
  /** Optional sensor-reported values (used for data-validation / drift detection) */
  reportedReadings?: Partial<Record<SensorId, number>>;
  commLink: boolean;
  thresholds: Thresholds;
}

export interface DecisionOutput {
  targetGateOpening: number;
  nextMode: SystemMode;
  ruleId: RuleId;
  reason: string;
  alert: {
    severity: AlertSeverity;
    title: string;
    message: string;
    category: 'fail_safe' | 'flood' | 'reservoir' | 'eflow' | 'quality';
  } | null;
  effectiveThresholds: EffectiveThresholds;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function applyGateRateLimit(
  currentPct: number,
  targetPct: number,
  maxSpeedPctPerSec: number,
  dtSeconds: number
): number {
  const maxStep = Math.max(0.01, maxSpeedPctPerSec * dtSeconds);
  const delta = targetPct - currentPct;
  if (Math.abs(delta) <= maxStep) {
    return clamp(Number(targetPct.toFixed(2)), 0, 100);
  }
  const next = currentPct + Math.sign(delta) * maxStep;
  return clamp(Number(next.toFixed(2)), 0, 100);
}

/** Physical plausibility bounds used by data-validation layer to catch drifting/corrupt sensors */
const PLAUSIBILITY_BOUNDS: Record<SensorId, [number, number]> = {
  S1: [0, 100],
  S2: [0.05, 6.0],
  S3: [0, 200],
  S4: [0, 16],
  S5: [0, 50],
  S6: [1, 13.5],
  S7: [0, 300],
  S8: [0, 100],
  S9: [0, 250],
};

function sensorTag(id: SensorId): string {
  return `${id} ${NODE_CATALOG[id].name}`;
}

export function evaluateDecision(input: DecisionInput): DecisionOutput {
  const {
    reservoirLevel,
    downstreamLevel,
    flowRate,
    DO,
    gateOpening,
    rainRateMmH,
    manualGateTarget,
    mode,
    season,
    floodStatus,
    sensorFaults,
    reportedReadings,
    commLink,
    thresholds,
  } = input;

  const effectiveThresholds = getEffectiveThresholds(thresholds, season);

  // =========================================================================
  // PRIORITY 1: Sensor Offline / Noisy-Drift Validation OR Comms Loss -> FAIL_SAFE
  // =========================================================================
  const offlineSensors = SENSOR_IDS.filter(
    (id) => (thresholds.showOptionalSensors || !NODE_CATALOG[id].optional) && sensorFaults[id] === 'OFFLINE'
  );
  const driftingSensors = SENSOR_IDS.filter((id) => {
    if (!thresholds.showOptionalSensors && NODE_CATALOG[id].optional) return false;
    if (sensorFaults[id] === 'DRIFT') return true;
    const val = reportedReadings?.[id];
    if (typeof val === 'number') {
      const [lo, hi] = PLAUSIBILITY_BOUNDS[id];
      if (!Number.isFinite(val) || val < lo || val > hi) return true;
    }
    return false;
  });

  if (!commLink || offlineSensors.length > 0 || driftingSensors.length > 0) {
    const parts: string[] = [];
    if (!commLink) {
      parts.push('HW-LORA LoRa/GSM communication link offline');
    }
    if (offlineSensors.length > 0) {
      parts.push(`${offlineSensors.map(sensorTag).join(', ')} offline`);
    }
    if (driftingSensors.length > 0) {
      parts.push(
        `${driftingSensors.map(sensorTag).join(', ')} noisy/drifting (failed validation)`
      );
    }
    const cause = parts.join(' & ');

    return {
      targetGateOpening: clamp(gateOpening, 0, 100),
      nextMode: 'FAIL_SAFE',
      ruleId: 'RULE_1_FAIL_SAFE',
      reason: `${cause} -> FAIL_SAFE; S8 Gate frozen at ${gateOpening.toFixed(
        0
      )}% pending manual inspection.`,
      alert: {
        severity: 'critical',
        title: !commLink
          ? 'HW-LORA Link Lost — FAIL_SAFE'
          : offlineSensors.length > 0
          ? `${offlineSensors[0]} Offline — FAIL_SAFE`
          : `${driftingSensors[0]} Validation Fault — FAIL_SAFE`,
        message: `${cause}. Gate locked at ${gateOpening.toFixed(0)}%.`,
        category: 'fail_safe',
      },
      effectiveThresholds,
    };
  }

  // =========================================================================
  // PRIORITY 2: Flood Warning Protocol -> CLOSE E-flow release immediately
  // =========================================================================
  const levelFlood = downstreamLevel >= thresholds.floodLevel;
  const rainFlood = thresholds.showOptionalSensors && rainRateMmH >= thresholds.floodRainMmH;
  if (floodStatus || levelFlood || rainFlood) {
    const nextMode: SystemMode = mode === 'MANUAL' ? 'MANUAL' : 'AUTO';
    const floodSource = levelFlood
      ? `${sensorTag('S2')} (${downstreamLevel.toFixed(2)}m >= ${thresholds.floodLevel.toFixed(2)}m)`
      : rainFlood
      ? `${sensorTag('S9')} (${rainRateMmH.toFixed(0)} mm/h >= ${thresholds.floodRainMmH} mm/h)`
      : `${sensorTag('S2')} (${downstreamLevel.toFixed(2)}m) + ${sensorTag('S9')} (${rainRateMmH.toFixed(0)} mm/h)`;

    return {
      targetGateOpening: mode === 'MANUAL' ? clamp(manualGateTarget, 0, 100) : 0,
      nextMode,
      ruleId: 'RULE_2_FLOOD_PROTOCOL',
      reason: `Flood Warning via ${floodSource} -> ${
        mode === 'MANUAL'
          ? 'Operator manual override active; flood protocol advises closing gate to 0%.'
          : 'Closing sluice gate to 0% & alerting control room.'
      }`,
      alert: {
        severity: 'critical',
        title: 'Flood Warning Active',
        message: `${floodSource} triggered Flood Protocol.`,
        category: 'flood',
      },
      effectiveThresholds,
    };
  }

  // =========================================================================
  // PRIORITY 3: Reservoir Safe Minimum -> Protect Water Supply
  // =========================================================================
  if (reservoirLevel <= thresholds.reservoirSafeMin) {
    return {
      targetGateOpening: 0,
      nextMode: mode === 'MANUAL' ? 'MANUAL' : 'AUTO',
      ruleId: 'RULE_3_RESERVOIR_SAFE_MIN',
      reason: `${sensorTag('S1')} (${reservoirLevel.toFixed(1)}% <= ${thresholds.reservoirSafeMin.toFixed(
        0
      )}% safe min) -> Gate closed to protect water supply.`,
      alert: {
        severity: 'warning',
        title: 'S1 Reservoir Low — Release Blocked',
        message: `${sensorTag('S1')} at ${reservoirLevel.toFixed(
          1
        )}% <= ${thresholds.reservoirSafeMin}% safe minimum.`,
        category: 'reservoir',
      },
      effectiveThresholds,
    };
  }

  // =========================================================================
  // MANUAL MODE: Operator Direct Control
  // =========================================================================
  if (mode === 'MANUAL') {
    const clampedManual = clamp(manualGateTarget, 0, 100);
    return {
      targetGateOpening: clampedManual,
      nextMode: 'MANUAL',
      ruleId: 'MANUAL_OVERRIDE',
      reason: `Manual override active -> HW-MOTOR holding gate at ${clampedManual.toFixed(
        0
      )}% (${sensorTag('S1')} at ${reservoirLevel.toFixed(1)}%).`,
      alert: null,
      effectiveThresholds,
    };
  }

  // =========================================================================
  // PRIORITY 4: E-Flow Deficit -> Proportional Gate Opening
  // =========================================================================
  const levelLow = downstreamLevel < effectiveThresholds.minDownstreamLevel;
  const doLow = DO < effectiveThresholds.minDO;
  const flowLow = flowRate < effectiveThresholds.minFlowRate;

  if (levelLow || doLow || flowLow) {
    const levelDeficitRatio = levelLow
      ? (effectiveThresholds.minDownstreamLevel - downstreamLevel) /
        effectiveThresholds.minDownstreamLevel
      : 0;
    const doDeficitRatio = doLow
      ? (effectiveThresholds.minDO - DO) / effectiveThresholds.minDO
      : 0;
    const flowDeficitRatio = flowLow
      ? (effectiveThresholds.minFlowRate - flowRate) / effectiveThresholds.minFlowRate
      : 0;

    const maxDeficitRatio = Math.max(levelDeficitRatio, doDeficitRatio, flowDeficitRatio);
    const requiredFlow = effectiveThresholds.minFlowRate;
    const deficitFlow = maxDeficitRatio * requiredFlow * 2.2;
    const targetOpening = Math.round(clamp((deficitFlow / requiredFlow) * 100, 10, 100));

    const triggers: string[] = [];
    if (levelLow) {
      triggers.push(
        `${sensorTag('S2')} ${downstreamLevel.toFixed(2)}m < ${effectiveThresholds.minDownstreamLevel.toFixed(2)}m`
      );
    }
    if (doLow) {
      triggers.push(
        `${sensorTag('S4')} ${DO.toFixed(1)} mg/L < ${effectiveThresholds.minDO.toFixed(1)} mg/L`
      );
    }
    if (flowLow) {
      triggers.push(
        `${sensorTag('S3')} ${flowRate.toFixed(1)} m³/s < ${effectiveThresholds.minFlowRate.toFixed(1)} m³/s`
      );
    }

    const seasonNote = season === 'BREEDING' ? ' [Breeding Season 1.3x]' : '';
    return {
      targetGateOpening: targetOpening,
      nextMode: 'AUTO',
      ruleId: 'RULE_4_EFLOW_PROPORTIONAL',
      reason: `${triggers.join(' & ')}${seasonNote} while ${sensorTag('S1')} at ${reservoirLevel.toFixed(
        0
      )}% > ${thresholds.reservoirSafeMin}% -> opening gate to ${targetOpening}%.`,
      alert:
        maxDeficitRatio > 0.35
          ? {
              severity: 'warning',
              title: 'E-Flow Deficit Active',
              message: `${triggers.join(' | ')} -> Gate opened to ${targetOpening}%.`,
              category: 'eflow',
            }
          : null,
      effectiveThresholds,
    };
  }

  // =========================================================================
  // PRIORITY 5: Normal Conditions with Hysteresis Band
  // =========================================================================
  const aboveHysteresis =
    downstreamLevel >= effectiveThresholds.closeDownstreamLevel &&
    DO >= effectiveThresholds.closeDO &&
    flowRate >= effectiveThresholds.closeFlowRate;

  if (!aboveHysteresis && gateOpening > 0) {
    return {
      targetGateOpening: gateOpening,
      nextMode: 'AUTO',
      ruleId: 'RULE_5_NORMAL_HYSTERESIS_HOLD',
      reason: `${sensorTag('S2')} (${downstreamLevel.toFixed(2)}m) & ${sensorTag(
        'S4'
      )} (${DO.toFixed(1)} mg/L) in hysteresis band -> holding gate at ${gateOpening.toFixed(
        0
      )}% to avoid chattering.`,
      alert: null,
      effectiveThresholds,
    };
  }

  const nextCloseTarget =
    gateOpening > 0
      ? Math.max(0, Number((gateOpening - thresholds.gateCloseStepPctPerSec).toFixed(1)))
      : 0;

  return {
    targetGateOpening: nextCloseTarget,
    nextMode: 'AUTO',
    ruleId: 'RULE_5_NORMAL_GRADUAL_CLOSE',
    reason:
      gateOpening > 0
        ? `${sensorTag('S2')} (${downstreamLevel.toFixed(2)}m), ${sensorTag('S3')} (${flowRate.toFixed(
            1
          )} m³/s) & ${sensorTag('S4')} (${DO.toFixed(1)} mg/L) healthy -> closing gate gradually toward 0%.`
        : `${sensorTag('S2')} (${downstreamLevel.toFixed(2)}m), ${sensorTag('S3')} (${flowRate.toFixed(
            1
          )} m³/s) & ${sensorTag('S4')} (${DO.toFixed(1)} mg/L) optimal -> gate closed at 0%.`,
    alert: null,
    effectiveThresholds,
  };
}
