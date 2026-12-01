/**
 * JalRaksha Sensor & Hardware Catalog (Single Source of Truth)
 * -------------------------------------------------------------
 * Defines IDs, names, units, wiring interfaces, ecological rationale,
 * 3D world positions, and packet colors for every sensor (S1-S9) and
 * control/power hardware component so the 3D scene, dashboard cards,
 * legend, tooltips, and decision engine match 100%.
 */

export type CoreSensorId = 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7';
export type OptionalSensorId = 'S8' | 'S9';
export type SensorId = CoreSensorId | OptionalSensorId;

export type HardwareId =
  | 'HW-ESP32'
  | 'HW-LORA'
  | 'HW-RELAY'
  | 'HW-MOTOR'
  | 'HW-SOLAR'
  | 'HW-BATTERY'
  | 'HW-CLOUD';

export type SceneNodeId = SensorId | HardwareId;

export type SensorFaultMode = 'OK' | 'OFFLINE' | 'DRIFT';

export interface NodeMetadata {
  id: SceneNodeId;
  kind: 'sensor' | 'hardware';
  name: string;
  shortName: string;
  unit: string;
  color: string;
  measures: string;
  aquaticImportance: string;
  decisionEngineRole: string;
  normalRange: string;
  wiringInterface: string;
  tourCaption: string;
  position: [number, number, number];
  labelOffset: [number, number, number];
  cameraOffset: [number, number, number];
  optional?: boolean;
}

export const SENSOR_IDS: SensorId[] = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9'];
export const CORE_SENSOR_IDS: CoreSensorId[] = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'];

export const NODE_CATALOG: Record<SceneNodeId, NodeMetadata> = {
  S1: {
    id: 'S1',
    kind: 'sensor',
    name: 'Reservoir Water Level Sensor',
    shortName: 'Reservoir Level',
    unit: '%',
    color: '#60a5fa',
    measures: 'Upstream reservoir water depth & storage percentage',
    aquaticImportance:
      'Ensures dam releases never drain municipal/agricultural reserve below safe minimum (30%).',
    decisionEngineRole:
      'Rule 3 (Reservoir Protection): Blocks E-flow release & closes gate if S1 <= 30%.',
    normalRange: '35% – 95%',
    wiringInterface: 'Ultrasonic JSN-SR04T -> ESP32 GPIO 12 / 14 (Trig/Echo)',
    tourCaption:
      'S1 Reservoir Water Level Sensor mounts on the upstream dam wall and beams ultrasonic pulses to track stored water before allowing E-flow releases.',
    position: [-1.45, 2.95, -2.5],
    labelOffset: [-1.2, 1.35, 0],
    cameraOffset: [-4.6, 4.8, 1.8],
  },
  S2: {
    id: 'S2',
    kind: 'sensor',
    name: 'Downstream Water Level Sensor',
    shortName: 'Downstream Level',
    unit: 'm',
    color: '#38bdf8',
    measures: 'Downstream river depth relative to riverbed datum',
    aquaticImportance:
      'Maintains minimum habitat depth so fish are not stranded in shallow pools during droughts.',
    decisionEngineRole:
      'Rule 2 (Flood >= 3.2m closes gate) & Rule 4 (Level < 1.2m opens gate proportionally).',
    normalRange: '1.20 – 2.80 m',
    wiringInterface: 'Pressure + Ultrasonic -> ESP32 ADC1_CH6 (GPIO 34)',
    tourCaption:
      'S2 Downstream Water Level Sensor monitors river depth right below the sluice gate against a submerged measurement ruler.',
    position: [4.6, 0.2, -2.35],
    labelOffset: [0, 2.35, -0.4],
    cameraOffset: [6.8, 2.6, 2.6],
  },
  S3: {
    id: 'S3',
    kind: 'sensor',
    name: 'Water Flow Rate Sensor',
    shortName: 'Flow Rate',
    unit: 'm³/s',
    color: '#2dd4bf',
    measures: 'Mid-channel volumetric river discharge',
    aquaticImportance:
      'Continuous current transports nutrients, prevents stagnation, and cues fish migration & spawning.',
    decisionEngineRole:
      'Rule 4 (E-Flow Deficit): Opens gate proportionally if S3 < 18 m³/s (23.4 m³/s in breeding).',
    normalRange: '18 – 55 m³/s',
    wiringInterface: 'Hall-Effect Inline Turbine -> ESP32 Interrupt GPIO 27',
    tourCaption:
      'S3 Water Flow Rate Sensor uses a spinning mid-channel turbine whose RPM scales directly with river discharge.',
    position: [7.4, -0.35, 0.0],
    labelOffset: [0, 1.9, 0.4],
    cameraOffset: [9.8, 2.0, 4.4],
  },
  S4: {
    id: 'S4',
    kind: 'sensor',
    name: 'Dissolved Oxygen (DO) Sensor',
    shortName: 'Dissolved Oxygen',
    unit: 'mg/L',
    color: '#34d399',
    measures: 'Oxygen dissolved in downstream river water',
    aquaticImportance:
      'Fish suffocate below 5.0 mg/L (6.5 mg/L in breeding season). Low DO triggers gate opening for aeration.',
    decisionEngineRole:
      'Rule 4 (E-Flow Deficit): Primary biological trigger opening gate when S4 < minDO.',
    normalRange: '5.5 – 10.5 mg/L',
    wiringInterface: 'Galvanic DO Probe + Amplifier -> ESP32 ADC1_CH7 (GPIO 35)',
    tourCaption:
      'S4 Dissolved Oxygen Sensor tracks breathable oxygen for aquatic life; its rising bubble halo expands as aeration improves.',
    position: [9.6, -0.25, -1.7],
    labelOffset: [-0.4, 2.25, -0.3],
    cameraOffset: [11.6, 2.0, 2.8],
  },
  S5: {
    id: 'S5',
    kind: 'sensor',
    name: 'Temperature Sensor',
    shortName: 'Water Temp',
    unit: '°C',
    color: '#fb923c',
    measures: 'Submerged water temperature',
    aquaticImportance:
      'Warm water holds less oxygen and raises fish metabolic oxygen demand during heat waves.',
    decisionEngineRole:
      'Rule 1 (Validation Fail-Safe if offline/drifting) + drives thermal DO depletion model.',
    normalRange: '16 – 29 °C',
    wiringInterface: 'DS18B20 Waterproof 1-Wire -> ESP32 GPIO 4',
    tourCaption:
      'S5 Temperature Sensor sits beside the DO probe; its thermal tip shifts from cool blue to hot red during heat waves.',
    position: [11.1, -0.25, -2.05],
    labelOffset: [0.5, 1.75, -0.4],
    cameraOffset: [13.2, 2.0, 2.5],
  },
  S6: {
    id: 'S6',
    kind: 'sensor',
    name: 'pH Sensor',
    shortName: 'Water pH',
    unit: 'pH',
    color: '#c084fc',
    measures: 'Acidity / alkalinity balance of river water',
    aquaticImportance:
      'Extreme pH (< 6.5 or > 8.5) damages fish gills and increases ammonia toxicity.',
    decisionEngineRole:
      'Rule 1 (Validation Fail-Safe) + Aquatic Water Quality & Fish Health Index monitor.',
    normalRange: '6.5 – 8.5 pH',
    wiringInterface: 'BNC Glass Electrode -> ESP32 ADC1_CH4 (GPIO 32)',
    tourCaption:
      'S6 pH Sensor features an optical glass bulb glowing along the pH color scale to spot industrial runoff or acidification.',
    position: [12.4, -0.25, 1.65],
    labelOffset: [0, 1.95, 0.5],
    cameraOffset: [14.5, 2.2, 5.2],
  },
  S7: {
    id: 'S7',
    kind: 'sensor',
    name: 'Turbidity Sensor',
    shortName: 'Turbidity',
    unit: 'NTU',
    color: '#fbbf24',
    measures: 'Suspended silt & particulate cloudiness',
    aquaticImportance:
      'High turbidity (> 50 NTU) clogs fish gills, blocks light for aquatic plants, and signals flood runoff.',
    decisionEngineRole:
      'Rule 1 (Validation Fail-Safe) + Silt/Flood runoff indicator in Impact & Water Shader.',
    normalRange: '5 – 35 NTU',
    wiringInterface: 'Optical IR Scatter Probe -> ESP32 ADC1_CH5 (GPIO 33)',
    tourCaption:
      'S7 Turbidity Sensor shines an optical beam across water; the beam dims as flood silt and mud increase.',
    position: [14.0, -0.25, -1.55],
    labelOffset: [0.2, 2.0, -0.3],
    cameraOffset: [16.2, 2.2, 3.2],
  },
  S8: {
    id: 'S8',
    kind: 'sensor',
    name: 'Gate Position Feedback Sensor',
    shortName: 'Gate Encoder',
    unit: '%',
    color: '#818cf8',
    measures: 'Closed-loop sluice gate lift height percentage',
    aquaticImportance:
      'Verifies the physical gate moved to the exact commanded E-flow opening without mechanical jam.',
    decisionEngineRole:
      'Rule 1 (Validation Fail-Safe) + Closed-loop position feedback confirming gate command.',
    normalRange: '0 – 100 %',
    wiringInterface: 'Linear Potentiometer -> ESP32 ADC1_CH3 (GPIO 39)',
    tourCaption:
      'S8 Gate Position Feedback Sensor tracks real mechanical gate travel along the hoist rail for closed-loop verification.',
    position: [0.45, 2.55, 2.15],
    labelOffset: [1.1, 0.9, 0.6],
    cameraOffset: [4.5, 3.6, 5.8],
    optional: true,
  },
  S9: {
    id: 'S9',
    kind: 'sensor',
    name: 'Flood / Rain Warning Sensor',
    shortName: 'Rain Gauge',
    unit: 'mm/h',
    color: '#38bdf8',
    measures: 'Catchment rainfall intensity via tipping bucket',
    aquaticImportance:
      'Gives early warning of storm surges so flood protocol closes the E-flow gate safely.',
    decisionEngineRole:
      'Rule 2 (Flood Protocol): Triggers early flood closure when rainfall >= 45 mm/h.',
    normalRange: '0 – 25 mm/h',
    wiringInterface: 'Tipping Bucket Reed Switch -> ESP32 GPIO 18',
    tourCaption:
      'S9 Flood / Rain Warning Sensor uses a tipping-bucket gauge on the hillside to detect incoming storm surges early.',
    position: [3.6, 1.45, 5.6],
    labelOffset: [0, 1.4, 0.2],
    cameraOffset: [6.8, 3.8, 9.6],
    optional: true,
  },
  'HW-ESP32': {
    id: 'HW-ESP32',
    kind: 'hardware',
    name: 'ESP32 Controller',
    shortName: 'ESP32 MCU',
    unit: 'Hz',
    color: '#2dd4bf',
    measures: 'Edge microcontroller polling S1-S9 & running local fail-safe watchdog',
    aquaticImportance:
      'Aggregates all field sensors, validates bounds, and bridges telemetry to LoRa/GSM and the motor relay.',
    decisionEngineRole: 'Edge gateway enforcing local watchdog & forwarding S1-S9 telemetry.',
    normalRange: 'Online (2 Hz)',
    wiringInterface: 'Dual-Core 240MHz Wi-Fi/BLE + SPI LoRa + GPIO ADC Array',
    tourCaption:
      'ESP32 Controller collects all 9 sensor streams, performs signal validation, and routes commands to the gate driver.',
    position: [-0.35, 3.65, -4.6],
    labelOffset: [-0.4, 1.45, 0],
    cameraOffset: [-4.2, 6.2, -9.2],
  },
  'HW-LORA': {
    id: 'HW-LORA',
    kind: 'hardware',
    name: 'LoRa/GSM Module & Tower',
    shortName: 'LoRa/GSM',
    unit: 'dBm',
    color: '#38bdf8',
    measures: 'Long-range wireless telemetry link to cloud server',
    aquaticImportance:
      'Ensures remote dams stay monitored over kilometers; loss of signal triggers automatic FAIL-SAFE.',
    decisionEngineRole: 'Rule 1 (FAIL-SAFE): Loss of LoRa/GSM link locks gate immediately.',
    normalRange: '-65 dBm (Online)',
    wiringInterface: 'SX1278 LoRa SPI (GPIO 5/18/19/23) + SIM800L UART',
    tourCaption:
      'LoRa/GSM Module transmits sensor packets kilometers away to the cloud broker and receives gate commands.',
    position: [-1.7, 2.9, -7.2],
    labelOffset: [0, 4.45, 0],
    cameraOffset: [-5.5, 7.2, -12.0],
  },
  'HW-RELAY': {
    id: 'HW-RELAY',
    kind: 'hardware',
    name: 'Motor Driver + Relay',
    shortName: 'Motor Relay',
    unit: 'State',
    color: '#f59e0b',
    measures: 'H-bridge high-current relay switching actuator direction',
    aquaticImportance:
      'Isolates low-voltage ESP32 logic from heavy DC sluice motor current with hardware interlocks.',
    decisionEngineRole: 'Executes Rule 2/3/4/5 gate movement commands safely.',
    normalRange: 'IDLE / ACTIVE',
    wiringInterface: 'BTS7960 + Opto-Relay <- ESP32 PWM GPIO 25 / 26',
    tourCaption:
      'Motor Driver + Relay clicks into action whenever the decision engine commands a gate lift or closure.',
    position: [-0.15, 3.75, -2.35],
    labelOffset: [1.3, 1.15, -0.3],
    cameraOffset: [3.8, 5.4, -6.2],
  },
  'HW-MOTOR': {
    id: 'HW-MOTOR',
    kind: 'hardware',
    name: 'Motorised Gate Actuator',
    shortName: 'Gate Actuator',
    unit: 'RPM',
    color: '#fbbf24',
    measures: 'DC geared hoist driving sluice gate screw stem',
    aquaticImportance:
      'Translates digital E-flow targets into smooth, rate-limited physical water releases.',
    decisionEngineRole: 'Applies rate-limited sluice travel computed by Decision Engine.',
    normalRange: '0 – 60 RPM',
    wiringInterface: '24V DC Geared Motor <- BTS7960 Motor Driver',
    tourCaption:
      'Motorised Gate Actuator rotates its geared drive shaft whenever water release percentage changes.',
    position: [0, 4.15, 0],
    labelOffset: [0, 1.55, 0.3],
    cameraOffset: [4.8, 5.5, 4.8],
  },
  'HW-SOLAR': {
    id: 'HW-SOLAR',
    kind: 'hardware',
    name: 'Solar Panel',
    shortName: 'Solar PV',
    unit: 'W',
    color: '#facc15',
    measures: 'Photovoltaic power generation for off-grid dam station',
    aquaticImportance:
      'Keeps aquatic monitoring operational at remote river sites without grid electricity.',
    decisionEngineRole: 'Sustains continuous 24/7 sensor polling & telemetry uplink.',
    normalRange: '0 – 24 W',
    wiringInterface: '20W 18V PV Array -> MPPT Charge Controller',
    tourCaption:
      'Solar Panel tracks sun angle during day/night cycles to recharge the station battery.',
    position: [1.05, 3.65, -5.7],
    labelOffset: [0.9, 2.25, 0],
    cameraOffset: [4.5, 6.2, -9.8],
  },
  'HW-BATTERY': {
    id: 'HW-BATTERY',
    kind: 'hardware',
    name: 'Battery Backup',
    shortName: 'Battery',
    unit: '%',
    color: '#4ade80',
    measures: 'LiFePO4 backup energy reserve',
    aquaticImportance:
      'Powers sensors, LoRa radio, and emergency gate closure through night and monsoon storms.',
    decisionEngineRole: 'Guarantees emergency flood gate closure even during grid outage.',
    normalRange: '30 – 100 %',
    wiringInterface: '12V 24Ah LiFePO4 -> Buck 5V/3.3V & 24V Boost',
    tourCaption:
      'Battery Backup stores solar energy so telemetry and emergency flood closure work 24/7.',
    position: [-1.55, 3.65, -4.95],
    labelOffset: [-1.25, 1.05, 0],
    cameraOffset: [-5.2, 5.5, -8.8],
  },
  'HW-CLOUD': {
    id: 'HW-CLOUD',
    kind: 'hardware',
    name: 'Cloud Server + Decision Engine',
    shortName: 'Cloud Engine',
    unit: 'Rule',
    color: '#38bdf8',
    measures: 'MQTT/HTTP telemetry ingestion & 5-priority E-flow engine',
    aquaticImportance:
      'Evaluates ecological deficits, breeding thresholds, flood safety, and reservoir limits every tick.',
    decisionEngineRole: 'Runs Rules 1-5 priority decision tree every telemetry tick.',
    normalRange: 'Active',
    wiringInterface: 'MQTT Broker / HTTPS API <-> Web Digital Twin',
    tourCaption:
      'Cloud Server + Decision Engine evaluates all 5 priority rules and dispatches proportional gate commands back to the dam.',
    position: [0, 8.25, -6.5],
    labelOffset: [0, 1.35, 0],
    cameraOffset: [4.5, 9.8, -13.5],
  },
};
