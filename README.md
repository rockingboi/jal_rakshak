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

## Single-Page Architecture & Sections

JalRaksha is organized as a clean, responsive SaaS-grade scrolling page backed by a single Zustand simulation & tour store:

1. **Sticky Navbar (`src/components/Navbar.tsx`)**: JalRaksha logo, smooth-scroll section anchors (`Sensors`, `Decision Control`, `Simulation`) with IntersectionObserver active highlight, live mode badge (`AUTO` / `MANUAL` / `FAIL_SAFE`), LoRa/GSM link indicator, solar battery %, alert bell popover, and `ThemeToggle` (`Auto | Light | Dark`).
2. **Section 01 — Hero & Live Sensor Data (`src/sections/Hero.tsx`, `src/sections/SensorsSection.tsx`)**: Hero summary banner (`All parameters normal` / `Action required`, live clock, `1x/5x/20x` speed) followed by a responsive 4-column grid of sensor cards (`S1`–`S9`) featuring tabular values, status dot + label, threshold lines, 60-second sparklines, offline fallbacks (`OFFLINE / NO DATA`), and ecological detail popovers.
3. **Section 02 — Decision Control System (`src/sections/DecisionSection.tsx`)**:
   - **Left column**: Semicircle `GateGauge` (0–100% actual vs target, `AUTO`/`MANUAL` switch, manual override slider), `DecisionCard` (plain-language rationale quoting sensor IDs), and `RuleStepper` (5-priority evaluation hierarchy).
   - **Right column**: `ScenarioPanel` (Normal, Drought, Low DO, Breeding Season, Flood Warning, Reservoir Low, Sensor Failure `S1`–`S9` Offline / Noisy-Drift, Communication Loss, Reset, Auto Demo) and `SettingsPanel` (E-flow thresholds, sunrise/sunset hours, optional sensor visibility, plus collapsible Dev Time Override slider).
   - **Below columns**: Tabbed `Charts` & timestamped `EventLog` (with CSV export) plus a 4-card Impact row (`Fish Health Index`, `E-Flow Compliance`, `Water Released`, `Reservoir Safety`).
4. **Section 03 — Live 3D Simulation (`src/sections/SimulationSection.tsx`)**: Lazy-loaded (`React.lazy` + `Suspense`), IntersectionObserver-paused `~80vh` Three.js Digital Twin featuring procedural dam/gate/river/fish/hardware geometry, camera presets (`Overview`, `Dam & Gate`, `Downstream Fish View`, `Control Room`, `Sensor Tour`), label & graphics toggles, `SensorLegend`, hover tooltip, click drawer, and the 5-step `SensorTourOverlay` (`flying -> spotlight -> card -> exiting -> complete`).
5. **Footer (`src/sections/Footer.tsx`)**: Group G303, GLA University, Supervisor Mr. Rick Chatterjee, and team members.

---

## Automatic Time-Based Theme Engine

`src/theme/useTimeTheme.ts` and `src/theme/tokens.css` drive automatic day/night theming:
- **Auto mode (default)**: Light theme from `06:00` (`sunriseHour`) to `17:59`, switching automatically to Dark theme from `18:00` (`sunsetHour`) to `05:59`, re-evaluated every 60 seconds and configurable in **E-Flow Thresholds & Schedule** (plus a Dev Time Override slider for testing).
- **Manual override**: Users can switch between `Auto`, `Light`, and `Dark` anytime in the Navbar (persisted in `localStorage`).
- **3D Synchronization**: Changing theme automatically updates `useSimStore.isNight`, shifting sky, sun/moon lighting, and solar panel generation in real time.

---

## Folder Structure

```text
src/
├── engine/
│   ├── sensorCatalog.ts       # Single source of truth for S1-S9 + HW-* metadata & positions
│   ├── thresholds.ts          # E-flow limits, seasonal multipliers, sunrise/sunset & fault types
│   ├── decisionEngine.ts      # Pure 5-priority rule evaluator + drift validation + rate limit
│   ├── decisionEngine.test.ts # Vitest unit & integration tests
│   ├── simulation.ts          # Physics-lite river/reservoir/DO/rain & day/night solar model
│   └── scenarios.ts           # Scenario presets + 120s Auto Demo timeline
├── store/
│   ├── useSimStore.ts         # Zustand global state, telemetry, thresholds, faults, camera
│   ├── useTourStore.ts        # Tour state machine (flying | spotlight | card | exiting | complete)
│   └── tourController.test.ts # Vitest unit tests for Sensor Tour state transitions
├── theme/
│   ├── tokens.css             # CSS custom properties for Light & Dark palettes + 300ms transitions
│   ├── useTimeTheme.ts        # resolveTimeTheme() & auto/light/dark localStorage hook
│   ├── useTimeTheme.test.ts   # Unit tests for sunrise/sunset time theme resolution
│   └── ThemeToggle.tsx        # Auto | Light | Dark segmented selector
├── scene/
│   ├── Scene.tsx              # R3F Canvas (pauses rendering via frameloop when scrolled off-screen)
│   ├── TourController.tsx     # Exports CameraRig tour/camera controller
│   ├── Terrain.tsx, Water.tsx, Dam.tsx, Gate.tsx, Fish.tsx, Bubbles.tsx
│   ├── NodeChrome.tsx, Sensors.tsx, DataPackets.tsx, Weather.tsx, CameraRig.tsx
├── sections/
│   ├── Hero.tsx, SensorsSection.tsx, DecisionSection.tsx, SimulationSection.tsx, Footer.tsx
├── components/
│   ├── Navbar.tsx, SensorCard.tsx, GateGauge.tsx, DecisionCard.tsx, RuleStepper.tsx
│   ├── ScenarioPanel.tsx, SettingsPanel.tsx, Charts.tsx, EventLog.tsx, AlertCenter.tsx
│   └── SensorLegend.tsx, SensorHoverTooltip.tsx, SensorDetailDrawer.tsx, SensorTourOverlay.tsx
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
