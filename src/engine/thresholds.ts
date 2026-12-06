/**
 * JalRaksha Thresholds & Domain Types
 * -----------------------------------
 * Single source of truth for ecological flow (E-flow) limits, safety thresholds,
 * and shared simulation interfaces.
 */

import { SensorFaultMode, SensorId } from './sensorCatalog';

export type SystemMode = 'AUTO' | 'MANUAL' | 'FAIL_SAFE';
export type Season = 'NORMAL' | 'BREEDING';

export type SensorFaultMap = Record<SensorId, SensorFaultMode>;

export type ScenarioId =
  | 'NORMAL'
  | 'DROUGHT'
  | 'LOW_DO'
  | 'FLOOD'
  | 'RESERVOIR_LOW'
  | 'SENSOR_FAILURE'
  | 'COMMS_LOSS';

export interface Thresholds {
  /** Minimum downstream river depth (meters) needed to sustain aquatic habitat */
  minDownstreamLevel: number;
  /** Minimum downstream volumetric flow rate (m3/s) */
  minFlowRate: number;
  /** Minimum Dissolved Oxygen (mg/L) for healthy fish respiration */
  minDO: number;
  /** Multiplier applied during fish BREEDING season (e.g. 1.3 raises 5.0 DO -> 6.5 mg/L) */
  breedingMultiplier: number;
  /** Reservoir capacity (%) below which E-flow release stops to protect water supply */
  reservoirSafeMin: number;
  /** Downstream water level (m) above which flood protocol closes the gate */
  floodLevel: number;
  /** Rainfall intensity (mm/h) above which S9 raises early flood warning */
  floodRainMmH: number;
  /** Hysteresis band (fraction, e.g. 0.12 = 12%) above thresholds required before closing */
  hysteresisBand: number;
  /** Maximum gate travel speed (% per second) for smooth motor actuation */
  maxGateSpeedPctPerSec: number;
  /** Gradual closing step (% per second) when downstream conditions normalize */
  gateCloseStepPctPerSec: number;
  /** Safe pH lower and upper bounds for aquatic life */
  phMin: number;
  phMax: number;
  /** Maximum acceptable turbidity (NTU) before silt/pollution warning */
  turbidityMax: number;
  /** Toggle visibility of optional sensors S8 (Gate Encoder) and S9 (Rain Gauge) */
  showOptionalSensors: boolean;
  /** Local hour (0-23) when automatic Light theme starts */
  sunriseHour: number;
  /** Local hour (0-23) when automatic Dark theme starts */
  sunsetHour: number;
}

export const DEFAULT_THRESHOLDS: Thresholds = {
  minDownstreamLevel: 1.2,
  minFlowRate: 18.0,
  minDO: 5.0,
  breedingMultiplier: 1.3,
  reservoirSafeMin: 30.0,
  floodLevel: 3.2,
  floodRainMmH: 45.0,
  hysteresisBand: 0.12,
  maxGateSpeedPctPerSec: 12.0,
  gateCloseStepPctPerSec: 6.0,
  phMin: 6.5,
  phMax: 8.5,
  turbidityMax: 50.0,
  showOptionalSensors: true,
  sunriseHour: 6,
  sunsetHour: 18,
};

export function createHealthySensorFaultMap(): SensorFaultMap {
  return {
    S1: 'OK',
    S2: 'OK',
    S3: 'OK',
    S4: 'OK',
    S5: 'OK',
    S6: 'OK',
    S7: 'OK',
    S8: 'OK',
    S9: 'OK',
  };
}

export interface EffectiveThresholds {
  minDownstreamLevel: number;
  minFlowRate: number;
  minDO: number;
  closeDownstreamLevel: number;
  closeFlowRate: number;
  closeDO: number;
}

/**
 * Computes season-adjusted ecological thresholds and hysteresis closing thresholds.
 */
export function getEffectiveThresholds(
  thresholds: Thresholds,
  season: Season
): EffectiveThresholds {
  const mult = season === 'BREEDING' ? thresholds.breedingMultiplier : 1.0;
  const minDownstreamLevel = Number((thresholds.minDownstreamLevel * mult).toFixed(3));
  const minFlowRate = Number((thresholds.minFlowRate * mult).toFixed(2));
  const minDO = Number((thresholds.minDO * mult).toFixed(2));

  const h = thresholds.hysteresisBand;
  return {
    minDownstreamLevel,
    minFlowRate,
    minDO,
    closeDownstreamLevel: Number((minDownstreamLevel * (1 + h)).toFixed(3)),
    closeFlowRate: Number((minFlowRate * (1 + h)).toFixed(2)),
    closeDO: Number((minDO * (1 + h * 0.5)).toFixed(2)),
  };
}
