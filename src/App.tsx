import { Scene } from './scene/Scene';
import { AboutModal } from './ui/AboutModal';
import { AlertCenter } from './ui/AlertCenter';
import { ArchitectureModal } from './ui/ArchitectureModal';
import { BottomPanel } from './ui/BottomPanel';
import { DecisionPanel } from './ui/DecisionPanel';
import { GatePanel } from './ui/GatePanel';
import { ScenarioPanel } from './ui/ScenarioPanel';
import { SensorDetailDrawer } from './ui/SensorDetailDrawer';
import { SensorHoverTooltip } from './ui/SensorHoverTooltip';
import { SensorPanel } from './ui/SensorPanel';
import { SensorTourOverlay } from './ui/SensorTourOverlay';
import { TopBar } from './ui/TopBar';

export function App() {
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#030712] select-none">
      {/* Full-Bleed Interactive 3D Digital Twin */}
      <Scene />

      {/* Subtle Atmospheric Cockpit Vignette */}
      <div className="pointer-events-none fixed inset-0 z-[1] bg-gradient-to-b from-[#080e1a]/35 via-transparent to-[#080e1a]/55" />

      {/* Alert Banners & Auto-Demo Narration */}
      <AlertCenter />

      {/* Guided Sensor Tour Sequence (Fly-in -> Spotlight -> Card Reveal -> Hold -> Exit) */}
      <SensorTourOverlay />

      {/* Hover Tooltip & Click Detail Drawer */}
      <SensorHoverTooltip />
      <SensorDetailDrawer />

      {/* Stitch 12-Column Cockpit Overlay: Top Bar + Left Rail + Center Viewport/Bottom Drawer + Right Rail */}
      <div className="pointer-events-none relative z-10 flex h-full w-full flex-col gap-2.5 p-3">
        <TopBar />

        <div className="flex min-h-0 flex-1 items-stretch gap-3 overflow-hidden">
          {/* Left Floating Rail */}
          <SensorPanel />

          {/* Center Viewport Column + Bottom Docked Telemetry Drawer */}
          <div className="flex min-w-0 flex-1 flex-col justify-end">
            <BottomPanel />
          </div>

          {/* Right Floating Rail */}
          <aside className="pointer-events-auto flex w-[306px] shrink-0 flex-col gap-2.5 overflow-y-auto pl-0.5">
            <GatePanel />
            <DecisionPanel />
            <ScenarioPanel />
          </aside>
        </div>
      </div>

      {/* Modals */}
      <ArchitectureModal />
      <AboutModal />
    </div>
  );
}

export default App;
