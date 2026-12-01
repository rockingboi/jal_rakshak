# JalRaksha — Sensor-Driven Automatic Dam Gate System for Aquatic Life

**B.Tech CSE Final-Year Project — Group G303, GLA University**  
**Supervisor:** Mr. Rick Chatterjee  
**Team Members:** Garv Katara, Amisha, Tanisha Goyal, Gargi Lohia, Pravendra Jasawat

---

## Overview

**JalRaksha** is an interactive real-time **3D Digital Twin and Control Dashboard** demonstrating how an IoT-enabled dam sluice gate protects downstream aquatic ecosystems by maintaining the minimum **Environmental Flow (E-flow)** while respecting reservoir storage limits, flood safety, and hardware fail-safe protocols.

Everything runs client-side in the browser with a physics-lite river/dam simulation engine, a pure rule-based decision engine, and a stylized 60 FPS Three.js scene.

---

## Quick Setup & Run

```bash
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### Run Unit Tests & Production Build

```bash
npm test       # Runs Vitest suite for decision engine rules, validation & simulation
npm run build  # Runs strict TypeScript check (tsc -b) + Vite production bundle
```

---

## Sensor & Hardware Visualisation Acceptance Checklist

All 7 core sensors (`S1`–`S7`), 2 optional sensors (`S8`–`S9`, toggleable in **Thresholds**), and all 7 control/power hardware units are individually modelled in 3D with floating labels, hover tooltips, clickable detail drawers with 60s charts, `Sensor Legend` entries, and `TubeGeometry` wiring to the ESP32:

| ID | Component | 3D Model Behaviour | Individual Faultable | Label / Tooltip / Legend |
|---|---|---|---|---|
| **S1** | Reservoir Water Level Sensor | Dam-wall ultrasonic probe + pulsing downward sound cone | Yes (`OK` / `OFFLINE` / `DRIFT`) | Yes |
| **S2** | Downstream Water Level Sensor | Pole + submerged depth measurement ruler | Yes (`OK` / `OFFLINE` / `DRIFT`) | Yes |
| **S3** | Water Flow Rate Sensor | Mid-channel inline turbine spinning proportionally to flow | Yes (`OK` / `OFFLINE` / `DRIFT`) | Yes |
| **S4** | Dissolved Oxygen (DO) Sensor | Submerged probe with DO-scaled rising bubble halo | Yes (`OK` / `OFFLINE` / `DRIFT`) | Yes |
| **S5** | Temperature Sensor | Submerged probe with blue → amber → red thermal tip | Yes (`OK` / `OFFLINE` / `DRIFT`) | Yes |
| **S6** | pH Sensor | Submerged probe with pH-scale glowing glass bulb | Yes (`OK` / `OFFLINE` / `DRIFT`) | Yes |
| **S7** | Turbidity Sensor | Optical fork whose light beam dims with turbidity | Yes (`OK` / `OFFLINE` / `DRIFT`) | Yes |
| **S8** | Gate Position Feedback Sensor *(Optional)* | Linear rail encoder tracking gate opening % | Yes (`OK` / `OFFLINE` / `DRIFT`) | Yes |
| **S9** | Flood / Rain Warning Sensor *(Optional)* | Hillside rain gauge with animated tipping bucket | Yes (`OK` / `OFFLINE` / `DRIFT`) | Yes |
| **HW-ESP32** | ESP32 Controller | Enclosure with blinking status / fault LED | Watchdog alert | Yes |
| **HW-LORA** | LoRa/GSM Module & Tower | Antenna tower + pulsing RF rings | Yes (`LINK LOST`) | Yes |
| **HW-RELAY** | Motor Driver + Relay | Switch arm click animation + active LED | Follows `FAIL_SAFE` | Yes |
| **HW-MOTOR** | Motorised Gate Actuator | DC gear motor + flywheel spinning during travel | Frozen in `FAIL_SAFE` | Yes |
| **HW-SOLAR** | Solar Panel | Tilts with day/night sun angle, live W output | — | Yes |
| **HW-BATTERY** | Battery Backup | Vertical 3D charge bar scaled by `%` | — | Yes |
| **HW-CLOUD** | Cloud Server + Decision Engine | Cloud cluster running 5-priority rule evaluation | — | Yes |

Every displayed value is driven directly by `stepSimulation()` in `src/engine/simulation.ts`, and every decision engine `reason` string quotes the exact triggering sensor IDs and names.

---

## Folder Structure

```text
src/
├── engine/
│   ├── sensorCatalog.ts       # Single source of truth for S1-S9 + HW-* metadata & positions
│   ├── thresholds.ts          # E-flow limits, seasonal multipliers, fault types
│   ├── decisionEngine.ts      # Pure 5-priority rule evaluator + drift validation + rate limit
│   ├── decisionEngine.test.ts # Vitest unit & integration tests (11 cases)
│   ├── simulation.ts          # Physics-lite river/reservoir/DO/rain model
│   └── scenarios.ts           # Scenario presets + 120s Auto Demo timeline
├── store/
│   └── useSimStore.ts         # Zustand global state, selection, hover, Sensor Tour, Auto Demo
├── scene/
│   ├── Scene.tsx              # R3F Canvas, simulation clock, post-processing
│   ├── Terrain.tsx            # Hills, reservoir basin, cracked drought riverbed
│   ├── Water.tsx              # Custom GLSL water shader (height, flow, turbidity, pH)
│   ├── Dam.tsx                # Concrete dam wall, piers, spillway apron
│   ├── Gate.tsx               # Motorized sluice gate, HW-MOTOR gear, beacon, release jet
│   ├── Fish.tsx               # 24 instanced fish reacting to DO & river level
│   ├── Bubbles.tsx            # Instanced dissolved oxygen bubbles
│   ├── NodeChrome.tsx         # Shared floating Html labels, selection ring, fault sparks
│   ├── Sensors.tsx            # S1-S9 individual 3D sensor probes + HW-* control/power models
│   ├── DataPackets.tsx        # TubeGeometry cables + color-coded sensor ID packets
│   ├── Weather.tsx            # Day/night cycle, sun/moon lighting, flood rain particles
│   └── CameraRig.tsx          # OrbitControls + presets + focus-on-click + Sensor Tour
├── ui/
│   ├── TopBar.tsx             # Mode, season, LoRa, battery/solar, Labels toggle, Auto Demo, Sensor Tour
│   ├── SensorPanel.tsx        # Left telemetry cards (S1-S9) + Sensor Legend + Impact widget
│   ├── SensorLegend.tsx       # Permanent clickable legend (ID, color, value, status)
│   ├── SensorHoverTooltip.tsx # Rich hover tooltip card (role, range, threshold, wiring pinout)
│   ├── SensorDetailDrawer.tsx # Click drawer with 60s live chart + per-sensor fault buttons
│   ├── GatePanel.tsx          # Circular gate gauge + AUTO/MANUAL/override slider
│   ├── DecisionPanel.tsx      # Current rule fired + plain-English sensor-ID explanation
│   ├── ScenarioPanel.tsx      # Scenario buttons, per-sensor fault/drift selector, sliders, cameras
│   ├── BottomPanel.tsx        # Tabbed container for Charts / Events / Settings
│   ├── Charts.tsx             # Live Recharts telemetry & gate vs reservoir graphs
│   ├── EventLog.tsx           # Timestamped log table + CSV export
│   ├── SettingsPanel.tsx      # Live threshold editor + S8/S9 optional sensor toggle
│   ├── AlertCenter.tsx        # Critical banners, toasts, Auto Demo & Sensor Tour captions
│   ├── ArchitectureModal.tsx  # Animated end-to-end IoT pipeline diagram
│   └── AboutModal.tsx         # GLA University Group G303 project & team details
├── App.tsx
├── main.tsx
└── index.css
```

---

## How to Use Each Scenario (Demo & Viva Guide)

1. **Normal Flow:** Balanced inflow; `S2` (~1.65 m) and `S4` (~7.2 mg/L) exceed E-flow limits, so the gate stays closed (`0%`).
2. **Drought:** Inflow drops and temperature rises. The riverbed exposes dry cracks, `S2` level drops, fish slow down, and **Rule 4** opens the gate proportionally.
3. **Low DO (Heat Wave):** `S5` rises to `38°C`, dropping `S4` DO below `5.0 mg/L`. Fish rise toward the surface and turn pale until **Rule 4** opens the gate for aeration.
4. **Breeding Season (ON/OFF):** Multiplies ecological thresholds by `1.3×` (`S4` DO min rises from `5.0` to `6.5 mg/L`), triggering earlier and wider E-flow releases.
5. **Reservoir Low:** `S1` drops below `30%` safe minimum while downstream is dry. **Rule 3** overrides E-flow demand and closes the gate to protect water supply.
6. **Flood Warning:** `S9` Rain Gauge & `S2` Level surge while `S7` Turbidity turns the river muddy brown. **Rule 2** immediately closes the E-flow gate.
7. **Sensor Failure (Offline or Noisy/Drift):** Pick any individual sensor `S1`–`S9` and click **OFFLINE** or **Noisy/Drift**. The sensor turns grey/red with sparks, its cable stops pulsing (or flags erratic drift), and **Rule 1** switches to `FAIL_SAFE` naming that exact sensor.
8. **Communication Loss:** Cuts `HW-LORA` link; RF rings vanish, uplink packets stop, and **Rule 1** enters `FAIL_SAFE`.
9. **Sensor Tour & Auto Demo:** Click **Sensor Tour** in the top bar (or Camera Views) to fly through `S1`–`S9` one by one with captions, or click **Auto Demo** for the 2-minute scripted presentation.
