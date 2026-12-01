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
    <div className="relative h-screen w-screen overflow-hidden select-none">
      {/* Full-Screen Interactive 3D Digital Twin */}
      <Scene />

      {/* Alert Banners & Auto-Demo Narration */}
      <AlertCenter />

      {/* Guided Sensor Tour Sequence (Fly-in -> Spotlight -> Card Reveal -> Hold -> Exit) */}
      <SensorTourOverlay />

      {/* Hover Tooltip & Click Detail Drawer */}
      <SensorHoverTooltip />
      <SensorDetailDrawer />

      {/* Glassmorphism HUD Overlay */}
      <div className="pointer-events-none relative z-10 flex h-full w-full flex-col justify-between gap-2 p-2.5">
        <TopBar />

        <div className="flex min-h-0 flex-1 items-stretch justify-between gap-2.5 overflow-hidden">
          <SensorPanel />

          <aside className="pointer-events-auto flex w-72 flex-col gap-2 overflow-y-auto pl-1">
            <GatePanel />
            <DecisionPanel />
            <ScenarioPanel />
          </aside>
        </div>

        <BottomPanel />
      </div>

      {/* Modals */}
      <ArchitectureModal />
      <AboutModal />
    </div>
  );
}

export default App;
