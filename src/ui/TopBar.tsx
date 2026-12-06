import {
  BatteryCharging,
  Bell,
  Compass,
  Cpu,
  Eye,
  EyeOff,
  Info,
  Moon,
  Pause,
  Play,
  Radio,
  Sparkles,
  Sun,
} from 'lucide-react';
import { formatSimClock } from '../engine/simulation';
import { useSimStore } from '../store/useSimStore';

export function TopBar() {
  const sim = useSimStore((s) => s.sim);
  const simSpeed = useSimStore((s) => s.simSpeed);
  const isPaused = useSimStore((s) => s.isPaused);
  const isNight = useSimStore((s) => s.isNight);
  const lowGraphics = useSimStore((s) => s.lowGraphics);
  const showLabels = useSimStore((s) => s.showLabels);
  const autoDemo = useSimStore((s) => s.autoDemo);
  const sensorTour = useSimStore((s) => s.sensorTour);

  const setSimSpeed = useSimStore((s) => s.setSimSpeed);
  const togglePaused = useSimStore((s) => s.togglePaused);
  const toggleNight = useSimStore((s) => s.toggleNight);
  const toggleLowGraphics = useSimStore((s) => s.toggleLowGraphics);
  const toggleLabels = useSimStore((s) => s.toggleLabels);
  const setSeason = useSimStore((s) => s.setSeason);
  const setMode = useSimStore((s) => s.setMode);
  const setArchModalOpen = useSimStore((s) => s.setArchModalOpen);
  const setAboutModalOpen = useSimStore((s) => s.setAboutModalOpen);
  const startAutoDemo = useSimStore((s) => s.startAutoDemo);
  const stopAutoDemo = useSimStore((s) => s.stopAutoDemo);
  const startSensorTour = useSimStore((s) => s.startSensorTour);
  const stopSensorTour = useSimStore((s) => s.stopSensorTour);

  const hasAlert = Boolean(sim.activeAlert);

  return (
    <header className="hud-glass pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2">
      {/* Left: Brand & Custom Wave-Gate Emblem */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#161c28] border border-[#4fdbc8]/30 shadow-inner text-[#4fdbc8]">
          <svg
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
          >
            <path d="M3 16c2.5-2 5-2 7.5 0s5 2 7.5 0 3-1 3-1" />
            <path d="M3 20c2.5-2 5-2 7.5 0s5 2 7.5 0 3-1 3-1" />
            <path d="M6 12V4h12v8" />
            <path d="M10 4v8M14 4v8" />
          </svg>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-base font-semibold tracking-tight text-[#dde2f3]">
              JalRaksha
            </h1>
            <span className="rounded bg-[#4fdbc8]/15 border border-[#4fdbc8]/30 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#4fdbc8]">
              TWIN v2.4
            </span>
          </div>
          <p className="font-mono text-[10px] tracking-wider text-[#bbcac6]/80 hidden sm:block">
            Hydro-Ecological E-Flow Twin • GLA G303
          </p>
        </div>
      </div>

      {/* Center: Live Telemetry Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {/* Sim Clock */}
        <div className="flex items-center gap-1.5 rounded-lg bg-[#161c28]/85 px-2.5 py-1 border border-[#3c4947]/60">
          <span className="h-1.5 w-1.5 rounded-full bg-[#4fdbc8] glow-dot-primary animate-pulse" />
          <span className="font-mono text-[11px] font-medium text-[#dde2f3] tabular-nums">
            {formatSimClock(sim.simTimeSec)}
          </span>
        </div>

        {/* Mode Segmented Pill */}
        <div className="flex items-center rounded-lg bg-[#161c28]/90 p-0.5 border border-[#3c4947]/60">
          <button
            type="button"
            onClick={() => setMode('AUTO')}
            className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider transition-all ${
              sim.mode === 'AUTO'
                ? 'bg-[#14b8a6] text-[#00201c]'
                : 'text-[#bbcac6] hover:text-white'
            }`}
          >
            AUTO
          </button>
          <button
            type="button"
            onClick={() => setMode('MANUAL')}
            className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider transition-all ${
              sim.mode === 'MANUAL'
                ? 'bg-[#38bdf8] text-[#001e2c]'
                : 'text-[#bbcac6] hover:text-white'
            }`}
          >
            MANUAL
          </button>
          <span
            className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${
              sim.mode === 'FAIL_SAFE'
                ? 'bg-[#f43f5e]/30 text-[#ffb4ab] border border-[#f43f5e]/60 animate-pulse'
                : 'text-[#859490]/60'
            }`}
          >
            FAIL_SAFE
          </span>
        </div>

        {/* Season Pill */}
        <button
          type="button"
          onClick={() => setSeason(sim.season === 'BREEDING' ? 'NORMAL' : 'BREEDING')}
          className="flex items-center gap-1.5 rounded-lg bg-[#161c28]/85 px-2.5 py-1 border border-[#3c4947]/60 hover:border-[#4fdbc8]/40 transition-all"
          title="Toggle Breeding Season (1.3x thresholds)"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              sim.season === 'BREEDING'
                ? 'bg-amber-400 glow-dot-amber'
                : 'bg-[#4edea3] glow-dot-tertiary'
            }`}
          />
          <span className="font-mono text-[10px] text-[#bbcac6]">Season:</span>
          <span
            className={`font-mono text-[10px] font-semibold ${
              sim.season === 'BREEDING' ? 'text-amber-300' : 'text-[#4edea3]'
            }`}
          >
            {sim.season === 'BREEDING' ? 'Breeding 1.3x' : 'Normal'}
          </span>
        </button>

        {/* LoRa/GSM Link */}
        <div
          className={`flex items-center gap-1.5 rounded-lg px-2 py-1 border font-mono text-[10px] tabular-nums ${
            sim.commLink
              ? 'bg-[#161c28]/85 border-[#3c4947]/60 text-[#dde2f3]'
              : 'bg-rose-950/70 border-[#f43f5e]/60 text-[#ffb4ab] animate-pulse'
          }`}
          title="LoRa / GSM Telemetry Link"
        >
          <Radio className={`h-3.5 w-3.5 ${sim.commLink ? 'text-[#4fdbc8]' : 'text-[#f43f5e]'}`} />
          <span className="hidden md:inline">{sim.commLink ? '-64 dBm' : 'LINK LOST'}</span>
        </div>

        {/* Solar + Battery */}
        <div
          className="hidden xl:flex items-center gap-1.5 rounded-lg bg-[#161c28]/85 px-2.5 py-1 border border-[#3c4947]/60 font-mono text-[10px] text-[#dde2f3] tabular-nums"
          title="Remote Solar + Battery Backup"
        >
          <BatteryCharging className="h-3.5 w-3.5 text-[#4edea3]" />
          <span>
            {sim.solarInput.toFixed(1)}W | {sim.batteryLevel.toFixed(0)}%
          </span>
        </div>

        {/* Alert Bell */}
        <div
          className={`relative flex h-7 w-7 items-center justify-center rounded-lg border ${
            hasAlert
              ? 'bg-rose-950/60 border-[#f43f5e]/60 text-[#ffb4ab]'
              : 'bg-[#161c28]/85 border-[#3c4947]/60 text-[#bbcac6]'
          }`}
          title={sim.activeAlert ? sim.activeAlert.title : 'System Nominal'}
        >
          <Bell className={`h-3.5 w-3.5 ${hasAlert ? 'animate-bounce' : ''}`} />
          {hasAlert && (
            <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#f43f5e] font-mono text-[9px] font-bold text-white">
              !
            </span>
          )}
        </div>
      </div>

      {/* Right: Actions & Simulation Controls */}
      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={autoDemo.active ? stopAutoDemo : startAutoDemo}
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-all active:scale-95 ${
            autoDemo.active
              ? 'bg-[#f43f5e]/25 border border-[#f43f5e]/60 text-[#ffb4ab]'
              : 'bg-gradient-to-r from-[#14b8a6] to-[#00a6e0] text-[#00201c] hover:brightness-110'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{autoDemo.active ? 'Stop Demo' : 'Auto Demo'}</span>
        </button>

        <button
          type="button"
          onClick={sensorTour.active ? stopSensorTour : startSensorTour}
          className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium transition-all ${
            sensorTour.active
              ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
              : 'border-[#4fdbc8]/40 text-[#4fdbc8] hover:bg-[#4fdbc8]/10'
          }`}
          title="Guided 3D Sensor Tour (S1-S9)"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>{sensorTour.active ? 'Stop Tour' : 'Sensor Tour'}</span>
        </button>

        <button
          type="button"
          onClick={toggleLabels}
          className={`flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10px] transition-all ${
            showLabels
              ? 'bg-[#161c28]/85 border-[#4fdbc8]/35 text-[#4fdbc8]'
              : 'bg-[#161c28]/85 border-[#3c4947]/60 text-[#859490]'
          }`}
          title="Toggle 3D Sensor Labels"
        >
          {showLabels ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
          <span className="hidden 2xl:inline">{showLabels ? 'Labels: ON' : 'Labels: OFF'}</span>
        </button>

        {/* Sim Speed */}
        <div className="flex items-center rounded-lg bg-[#161c28]/90 p-0.5 border border-[#3c4947]/60">
          {([1, 5, 20] as const).map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => setSimSpeed(spd)}
              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold transition-all ${
                simSpeed === spd
                  ? 'bg-[#4fdbc8]/20 text-[#4fdbc8]'
                  : 'text-[#859490] hover:text-[#dde2f3]'
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={togglePaused}
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#161c28]/85 border border-[#3c4947]/60 text-[#bbcac6] hover:text-[#4fdbc8] hover:border-[#4fdbc8]/40 transition-all"
          title={isPaused ? 'Resume Simulation' : 'Pause Simulation'}
        >
          {isPaused ? <Play className="h-3.5 w-3.5 text-[#4edea3]" /> : <Pause className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={toggleNight}
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#161c28]/85 border border-[#3c4947]/60 text-[#bbcac6] hover:text-[#4fdbc8] hover:border-[#4fdbc8]/40 transition-all"
          title={isNight ? 'Switch to Day' : 'Switch to Night'}
        >
          {isNight ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-[#7bd0ff]" />}
        </button>

        <button
          type="button"
          onClick={toggleLowGraphics}
          className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-medium transition-all ${
            lowGraphics
              ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
              : 'bg-[#161c28]/85 border-[#3c4947]/60 text-[#bbcac6] hover:border-[#4fdbc8]/40'
          }`}
          title="Toggle HQ / Low GFX"
        >
          {lowGraphics ? 'LOW' : 'HQ'}
        </button>

        <button
          type="button"
          onClick={() => setArchModalOpen(true)}
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#161c28]/85 border border-[#3c4947]/60 text-[#bbcac6] hover:text-[#4fdbc8] hover:border-[#4fdbc8]/40 transition-all"
          title="System Architecture"
        >
          <Cpu className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setAboutModalOpen(true)}
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#161c28]/85 border border-[#3c4947]/60 text-[#bbcac6] hover:text-[#7bd0ff] hover:border-[#7bd0ff]/40 transition-all"
          title="About Group G303"
        >
          <Info className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
