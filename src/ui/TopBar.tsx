import {
  Activity,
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
  Waves,
  Zap,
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
  const setArchModalOpen = useSimStore((s) => s.setArchModalOpen);
  const setAboutModalOpen = useSimStore((s) => s.setAboutModalOpen);
  const startAutoDemo = useSimStore((s) => s.startAutoDemo);
  const stopAutoDemo = useSimStore((s) => s.stopAutoDemo);
  const startSensorTour = useSimStore((s) => s.startSensorTour);
  const stopSensorTour = useSimStore((s) => s.stopSensorTour);

  const modeBadgeClass =
    sim.mode === 'FAIL_SAFE'
      ? 'bg-red-500/20 text-red-300 border-red-500/50 animate-pulse'
      : sim.mode === 'MANUAL'
      ? 'bg-blue-500/20 text-blue-300 border-blue-500/50'
      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';

  const hasAlert = Boolean(sim.activeAlert);

  return (
    <header className="glass-panel pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2">
      {/* Brand + Subtitle */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400/30 to-cyan-500/20 border border-teal-400/40 text-teal-300 shadow-inner">
          <Waves className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold tracking-wide text-white">JalRaksha</h1>
            <span className="rounded-full bg-teal-500/15 px-2 py-0.5 text-[10px] font-medium text-teal-300 border border-teal-400/30">
              E-Flow Twin
            </span>
          </div>
          <p className="text-[11px] text-slate-400 hidden sm:block">
            Sensor-Driven Automatic Dam Gate System for Aquatic Life
          </p>
        </div>
      </div>

      {/* Live Telemetry Badges */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <div className="flex items-center gap-1.5 rounded-lg bg-slate-900/80 px-2 py-1 border border-slate-700/70 font-mono text-slate-200">
          <Activity className="h-3.5 w-3.5 text-teal-400" />
          <span>{formatSimClock(sim.simTimeSec)}</span>
        </div>

        <span className={`rounded-lg border px-2 py-1 font-semibold tracking-wider ${modeBadgeClass}`}>
          {sim.mode}
        </span>

        <span
          className={`rounded-lg border px-2 py-1 font-medium ${
            sim.season === 'BREEDING'
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              : 'bg-slate-800/80 text-slate-300 border-slate-700/70'
          }`}
        >
          {sim.season === 'BREEDING' ? '🐟 Breeding' : 'Normal'}
        </span>

        <div
          className={`flex items-center gap-1 rounded-lg border px-2 py-1 ${
            sim.commLink
              ? 'bg-sky-500/15 text-sky-300 border-sky-500/35'
              : 'bg-red-500/20 text-red-300 border-red-500/50 animate-pulse'
          }`}
          title="LoRa / GSM Telemetry Link"
        >
          <Radio className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{sim.commLink ? 'LoRa OK' : 'LINK LOST'}</span>
        </div>

        <div
          className="hidden xl:flex items-center gap-1.5 rounded-lg bg-slate-900/80 px-2 py-1 border border-slate-700/70 text-slate-200 font-mono"
          title="Solar + Battery Backup"
        >
          <span className="flex items-center gap-1 text-emerald-300">
            <BatteryCharging className="h-3.5 w-3.5" />
            {sim.batteryLevel.toFixed(0)}%
          </span>
          <span className="text-slate-600">|</span>
          <span className="flex items-center gap-1 text-amber-300">
            <Zap className="h-3.5 w-3.5" />
            {sim.solarInput.toFixed(1)}W
          </span>
        </div>

        <div
          className={`relative flex h-8 w-8 items-center justify-center rounded-lg border ${
            hasAlert
              ? 'bg-red-500/20 border-red-500/50 text-red-300'
              : 'bg-slate-900/80 border-slate-700/70 text-slate-400'
          }`}
          title={sim.activeAlert ? sim.activeAlert.title : 'No active alerts'}
        >
          <Bell className={`h-4 w-4 ${hasAlert ? 'animate-bounce' : ''}`} />
          {hasAlert && (
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-slate-950" />
          )}
        </div>
      </div>

      {/* Actions, Visual Toggles & Modals */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={autoDemo.active ? stopAutoDemo : startAutoDemo}
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
            autoDemo.active
              ? 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
              : 'bg-gradient-to-r from-teal-500/30 to-cyan-500/30 text-teal-100 border border-teal-400/40 hover:from-teal-500/45 hover:to-cyan-500/45'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {autoDemo.active ? 'Stop Demo' : 'Auto Demo'}
        </button>

        <button
          onClick={sensorTour.active ? stopSensorTour : startSensorTour}
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition ${
            sensorTour.active
              ? 'bg-amber-500/25 border-amber-400/50 text-amber-100'
              : 'bg-slate-900/80 border-slate-700/70 text-slate-200 hover:border-teal-400/50'
          }`}
          title="Guided 3D Sensor Tour (S1-S9)"
        >
          <Compass className="h-3.5 w-3.5 text-cyan-300" />
          <span>{sensorTour.active ? 'Stop Tour' : 'Sensor Tour'}</span>
        </button>

        <button
          onClick={toggleLabels}
          className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
            showLabels
              ? 'bg-teal-500/15 border-teal-400/40 text-teal-200'
              : 'bg-slate-900/80 border-slate-700/70 text-slate-400'
          }`}
          title="Show / Hide 3D floating labels"
        >
          {showLabels ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          <span className="hidden lg:inline">Labels</span>
        </button>

        <div className="flex items-center rounded-lg bg-slate-900/80 p-0.5 border border-slate-700/70">
          {([1, 5, 20] as const).map((spd) => (
            <button
              key={spd}
              onClick={() => setSimSpeed(spd)}
              className={`rounded-md px-2 py-1 text-[11px] font-mono font-semibold transition ${
                simSpeed === spd ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>

        <button
          onClick={togglePaused}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900/80 border border-slate-700/70 text-slate-200 hover:border-teal-400/50"
          title={isPaused ? 'Resume Simulation' : 'Pause Simulation'}
        >
          {isPaused ? <Play className="h-3.5 w-3.5 text-emerald-400" /> : <Pause className="h-3.5 w-3.5" />}
        </button>

        <button
          onClick={toggleNight}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900/80 border border-slate-700/70 text-slate-200 hover:border-teal-400/50"
          title={isNight ? 'Switch to Day' : 'Switch to Night'}
        >
          {isNight ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-sky-300" />}
        </button>

        <button
          onClick={toggleLowGraphics}
          className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
            lowGraphics
              ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
              : 'bg-slate-900/80 border-slate-700/70 text-slate-300 hover:border-teal-400/50'
          }`}
          title="Toggle Low Graphics mode"
        >
          {lowGraphics ? 'Low GFX' : 'HQ 3D'}
        </button>

        <button
          onClick={() => setArchModalOpen(true)}
          className="flex items-center gap-1 rounded-lg bg-slate-900/80 border border-slate-700/70 px-2 py-1.5 text-xs text-slate-200 hover:border-teal-400/50"
          title="System Architecture"
        >
          <Cpu className="h-3.5 w-3.5 text-teal-400" />
        </button>

        <button
          onClick={() => setAboutModalOpen(true)}
          className="flex items-center gap-1 rounded-lg bg-slate-900/80 border border-slate-700/70 px-2 py-1.5 text-xs text-slate-200 hover:border-teal-400/50"
          title="About Group G303"
        >
          <Info className="h-3.5 w-3.5 text-cyan-400" />
        </button>
      </div>
    </header>
  );
}
