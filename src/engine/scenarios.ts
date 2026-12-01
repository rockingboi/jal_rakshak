/**
 * JalRaksha Scenario Presets & 2-Minute Scripted Auto Demo
 */

import { SensorFaultMode, SensorId } from './sensorCatalog';
import { ScenarioId, Season } from './thresholds';

export interface ScenarioConfig {
  id: ScenarioId;
  label: string;
  shortLabel: string;
  description: string;
  rainfallInflow: number;
  ambientTemp: number;
  floodStatus: boolean;
  turbidityTarget: number;
  phTarget: number;
  commLink: boolean;
  failedSensor: SensorId | null;
  failedSensorMode?: SensorFaultMode;
  targetReservoirPct?: number;
}

export const SCENARIOS: Record<ScenarioId, ScenarioConfig> = {
  NORMAL: {
    id: 'NORMAL',
    label: 'Normal Flow',
    shortLabel: 'Normal',
    description: 'Healthy river inflow, moderate temperature, clear water and stable DO.',
    rainfallInflow: 1.0,
    ambientTemp: 24.0,
    floodStatus: false,
    turbidityTarget: 12.0,
    phTarget: 7.3,
    commLink: true,
    failedSensor: null,
  },
  DROUGHT: {
    id: 'DROUGHT',
    label: 'Drought',
    shortLabel: 'Drought',
    description: 'Dry spell lowers S2 downstream level & S4 DO; Rule 4 opens gate proportionally.',
    rainfallInflow: 0.12,
    ambientTemp: 33.5,
    floodStatus: false,
    turbidityTarget: 22.0,
    phTarget: 7.8,
    commLink: true,
    failedSensor: null,
  },
  LOW_DO: {
    id: 'LOW_DO',
    label: 'Low DO (Heat Wave)',
    shortLabel: 'Low DO',
    description: 'S5 Temperature spikes to 38°C, dropping S4 DO; gate opens for aeration.',
    rainfallInflow: 0.55,
    ambientTemp: 38.0,
    floodStatus: false,
    turbidityTarget: 26.0,
    phTarget: 7.7,
    commLink: true,
    failedSensor: null,
  },
  FLOOD: {
    id: 'FLOOD',
    label: 'Flood Warning',
    shortLabel: 'Flood',
    description: 'S9 Rain Gauge & S2 Level spike; S7 Turbidity turns muddy; Rule 2 closes gate.',
    rainfallInflow: 3.6,
    ambientTemp: 21.5,
    floodStatus: true,
    turbidityTarget: 82.0,
    phTarget: 6.7,
    commLink: true,
    failedSensor: null,
  },
  RESERVOIR_LOW: {
    id: 'RESERVOIR_LOW',
    label: 'Reservoir Low',
    shortLabel: 'Res. Low',
    description: 'S1 Reservoir falls below 30% safe minimum; gate refuses release.',
    rainfallInflow: 0.1,
    ambientTemp: 32.0,
    floodStatus: false,
    turbidityTarget: 24.0,
    phTarget: 7.6,
    commLink: true,
    failedSensor: null,
    targetReservoirPct: 24.0,
  },
  SENSOR_FAILURE: {
    id: 'SENSOR_FAILURE',
    label: 'Sensor Failure',
    shortLabel: 'Sensor Fault',
    description: 'Individual sensor goes offline or drifts; Rule 1 triggers FAIL-SAFE.',
    rainfallInflow: 0.9,
    ambientTemp: 25.0,
    floodStatus: false,
    turbidityTarget: 15.0,
    phTarget: 7.3,
    commLink: true,
    failedSensor: 'S4',
    failedSensorMode: 'OFFLINE',
  },
  COMMS_LOSS: {
    id: 'COMMS_LOSS',
    label: 'Communication Loss',
    shortLabel: 'Comms Loss',
    description: 'HW-LORA LoRa/GSM link drops; system freezes gate in FAIL-SAFE mode.',
    rainfallInflow: 0.9,
    ambientTemp: 25.0,
    floodStatus: false,
    turbidityTarget: 15.0,
    phTarget: 7.3,
    commLink: false,
    failedSensor: null,
  },
};

export interface DemoCue {
  atSec: number;
  title: string;
  caption: string;
  scenario?: ScenarioId;
  season?: Season;
  simSpeed?: 1 | 5 | 20;
  isNight?: boolean;
  cameraPreset?: 'OVERVIEW' | 'DAM_GATE' | 'FISH_VIEW' | 'CONTROL_ROOM' | 'SENSOR_TOUR';
  recoverManualToAuto?: boolean;
}

export const AUTO_DEMO_TIMELINE: DemoCue[] = [
  {
    atSec: 0,
    title: '1. Baseline Normal Flow',
    caption:
      'Normal river conditions: S2 Downstream Level (~1.65m) and S4 DO (~7.2 mg/L) exceed E-flow limits, so the gate stays closed at 0%.',
    scenario: 'NORMAL',
    season: 'NORMAL',
    simSpeed: 5,
    isNight: false,
    cameraPreset: 'OVERVIEW',
    recoverManualToAuto: true,
  },
  {
    atSec: 15,
    title: '2. Drought & Low Water Level',
    caption:
      'Drought begins: inflow drops and heat rises. S2 Downstream Water Level falls below 1.2m while fish slow down.',
    scenario: 'DROUGHT',
    season: 'NORMAL',
    simSpeed: 5,
    cameraPreset: 'FISH_VIEW',
  },
  {
    atSec: 30,
    title: '3. Proportional E-Flow Release',
    caption:
      'Rule 4 fires! Cloud Decision Engine commands HW-RELAY & HW-MOTOR to open the gate proportionally, restoring S3 Flow & S4 DO.',
    cameraPreset: 'DAM_GATE',
  },
  {
    atSec: 45,
    title: '4. Breeding Season Protection',
    caption:
      'Breeding Season ON: thresholds jump 1.3x (S4 DO min 6.5 mg/L, S2 Level 1.56m). Gate widens to protect fish spawning.',
    scenario: 'LOW_DO',
    season: 'BREEDING',
    simSpeed: 5,
    cameraPreset: 'FISH_VIEW',
  },
  {
    atSec: 60,
    title: '5. S1 Reservoir Safe-Minimum Guard',
    caption:
      'Rule 3 triggers! S1 Reservoir Water Level drops below 30% safe minimum. Gate closes to safeguard water supply.',
    scenario: 'RESERVOIR_LOW',
    season: 'NORMAL',
    simSpeed: 5,
    cameraPreset: 'OVERVIEW',
  },
  {
    atSec: 75,
    title: '6. Monsoon Flood Warning',
    caption:
      'Rule 2 triggers! S9 Rain Gauge & S2 Level surge while S7 Turbidity rises; Flood Protocol immediately closes the gate.',
    scenario: 'FLOOD',
    simSpeed: 5,
    isNight: true,
    cameraPreset: 'DAM_GATE',
  },
  {
    atSec: 92,
    title: '7. S4 Sensor Failure & FAIL-SAFE',
    caption:
      'Rule 1 triggers! S4 Dissolved Oxygen Sensor goes offline. System enters FAIL-SAFE, locks the gate, and awaits manual restoration.',
    scenario: 'SENSOR_FAILURE',
    simSpeed: 1,
    isNight: false,
    cameraPreset: 'CONTROL_ROOM',
  },
  {
    atSec: 106,
    title: '8. Recovery to Normal Auto Operation',
    caption:
      'Operator restores S4 sensor health and resumes AUTO mode. Downstream ecosystem stabilizes with hysteresis anti-chattering.',
    scenario: 'NORMAL',
    season: 'NORMAL',
    simSpeed: 5,
    cameraPreset: 'OVERVIEW',
    recoverManualToAuto: true,
  },
];

export const AUTO_DEMO_DURATION_SEC = 120;
