import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Compass,
  Cpu,
  Droplets,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sliders,
  Square,
  Thermometer,
  Waves,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { NODE_CATALOG, SENSOR_IDS, SensorId } from '../engine/sensorCatalog';
import { getEffectiveThresholds } from '../engine/thresholds';
import {
  TOUR_HOLD_DURATION_SEC,
  TourSpeed,
  useSimStore,
} from '../store/useSimStore';

function SensorIcon({ id }: { id: SensorId }) {
  switch (id) {
    case 'S1':
    case 'S2':
      return <Waves className="h-4 w-4 text-sky-300" />;
    case 'S3':
      return <Gauge className="h-4 w-4 text-teal-300" />;
    case 'S4':
      return <Droplets className="h-4 w-4 text-emerald-300" />;
    case 'S5':
      return <Thermometer className="h-4 w-4 text-orange-300" />;
    case 'S6':
      return <Activity className="h-4 w-4 text-purple-300" />;
    case 'S7':
      return <Activity className="h-4 w-4 text-amber-300" />;
    case 'S8':
      return <Sliders className="h-4 w-4 text-indigo-300" />;
    case 'S9':
      return <CloudRain className="h-4 w-4 text-cyan-300" />;
  }
}

export function SensorTourOverlay() {
  const sensorTour = useSimStore((s) => s.sensorTour);
  const sim = useSimStore((s) => s.sim);
  const thresholds = useSimStore((s) => s.thresholds);
  const history = useSimStore((s) => s.history);

  const toggleTourPaused = useSimStore((s) => s.toggleTourPaused);
  const setTourSpeed = useSimStore((s) => s.setTourSpeed);
  const tourNext = useSimStore((s) => s.tourNext);
  const tourPrev = useSimStore((s) => s.tourPrev);
  const tourJumpTo = useSimStore((s) => s.tourJumpTo);
  const stopSensorTour = useSimStore((s) => s.stopSensorTour);
  const startSensorTour = useSimStore((s) => s.startSensorTour);

  const cardRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGLineElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const [cardSide, setCardSide] = useState<'left' | 'right'>('right');

  const { tourPhase, paused, speed, stepIndex, phaseElapsedSec, currentSensorId } = sensorTour;

  // Keyboard shortcuts while tour is active or complete
  useEffect(() => {
    if (tourPhase === 'idle') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        toggleTourPaused();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        tourNext();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        tourPrev();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        stopSensorTour();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tourPhase, toggleTourPaused, tourNext, tourPrev, stopSensorTour]);

  // Keep SVG connector line attached between Card edge and projected 3D sensor point
  useEffect(() => {
    if (tourPhase !== 'card') return;
    let rafId = 0;

    const updateLine = () => {
      const rootStyle = document.documentElement.style;
      const sx = parseFloat(rootStyle.getPropertyValue('--tour-sx') || `${window.innerWidth * 0.5}`);
      const sy = parseFloat(rootStyle.getPropertyValue('--tour-sy') || `${window.innerHeight * 0.45}`);

      const desiredSide: 'left' | 'right' = sx < window.innerWidth * 0.5 ? 'right' : 'left';
      setCardSide((prev) => (prev !== desiredSide ? desiredSide : prev));

      if (cardRef.current && lineRef.current && dotRef.current) {
        const rect = cardRef.current.getBoundingClientRect();
        const x1 = desiredSide === 'right' ? rect.left : rect.right;
        const y1 = rect.top + rect.height * 0.38;
        lineRef.current.setAttribute('x1', String(x1));
        lineRef.current.setAttribute('y1', String(y1));
        lineRef.current.setAttribute('x2', String(sx));
        lineRef.current.setAttribute('y2', String(sy));
        dotRef.current.setAttribute('cx', String(sx));
        dotRef.current.setAttribute('cy', String(sy));
      }
      rafId = requestAnimationFrame(updateLine);
    };

    rafId = requestAnimationFrame(updateLine);
    return () => cancelAnimationFrame(rafId);
  }, [tourPhase, currentSensorId]);

  if (tourPhase === 'idle') return null;

  const visibleSensors = SENSOR_IDS.filter(
    (id) => thresholds.showOptionalSensors || !NODE_CATALOG[id].optional
  );
  const total = visibleSensors.length;

  // ── TOUR COMPLETE SCREEN ────────────────────────────────────────────────
  if (tourPhase === 'complete') {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-[14.5rem] z-40 flex justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel pointer-events-auto flex items-center gap-4 rounded-2xl border border-teal-400/50 bg-slate-950/92 px-5 py-3 shadow-2xl"
        >
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-teal-300">
              <Compass className="h-4 w-4" />
              Tour Complete
            </div>
            <p className="text-xs text-slate-300">
              Inspected all {total} sensors ({visibleSensors[0]}–{visibleSensors[total - 1]}) and
              returned to Overview.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={startSensorTour}
              className="flex items-center gap-1.5 rounded-xl bg-teal-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-teal-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart Tour
            </button>
            <button
              onClick={stopSensorTour}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const meta = currentSensorId ? NODE_CATALOG[currentSensorId] : null;
  const eff = getEffectiveThresholds(thresholds, sim.season);

  const currentThresholdText = (() => {
    switch (currentSensorId) {
      case 'S1':
        return `Safe Min: ${thresholds.reservoirSafeMin}%`;
      case 'S2':
        return `E-Flow >= ${eff.minDownstreamLevel.toFixed(2)}m | Flood < ${thresholds.floodLevel}m`;
      case 'S3':
        return `Min Flow >= ${eff.minFlowRate.toFixed(1)} m³/s`;
      case 'S4':
        return `Min DO >= ${eff.minDO.toFixed(1)} mg/L`;
      case 'S5':
        return 'Heat Alert > 34°C';
      case 'S6':
        return `Safe pH ${thresholds.phMin} – ${thresholds.phMax}`;
      case 'S7':
        return `Max Turbidity <= ${thresholds.turbidityMax} NTU`;
      case 'S8':
        return `Target Opening: ${sim.targetGateOpening.toFixed(0)}%`;
      case 'S9':
        return `Flood Rain >= ${thresholds.floodRainMmH} mm/h`;
      default:
        return '';
    }
  })();

  const fault = currentSensorId ? sim.sensorFaults[currentSensorId] : 'OK';
  const rawValue = currentSensorId ? sim.reportedReadings[currentSensorId] : 0;
  const isOffline = fault === 'OFFLINE';
  const isDrift = fault === 'DRIFT';

  const valueColorClass = isOffline
    ? 'text-red-400'
    : isDrift
    ? 'text-amber-300'
    : 'text-teal-300';

  const statusLabel = isOffline
    ? 'OFFLINE / NO DATA'
    : isDrift
    ? 'NOISY / DRIFT'
    : 'ONLINE';

  const statusBadgeClass = isOffline
    ? 'bg-red-500/25 text-red-300 border-red-500/50'
    : isDrift
    ? 'bg-amber-500/25 text-amber-200 border-amber-400/50'
    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';

  const holdPct =
    tourPhase === 'card'
      ? Math.min(100, (phaseElapsedSec / TOUR_HOLD_DURATION_SEC) * 100)
      : tourPhase === 'exiting'
      ? 100
      : 0;

  const showDimSpotlight = tourPhase === 'spotlight' || tourPhase === 'card';
  const chartData = history.slice(-60);

  return (
    <>
      {/* Spotlight Scene Dimming Vignette centered on active sensor */}
      <div
        className="pointer-events-none fixed inset-0 z-20 transition-opacity duration-500"
        style={{
          opacity: showDimSpotlight ? 1 : 0,
          background:
            'radial-gradient(circle 200px at var(--tour-sx, 50%) var(--tour-sy, 50%), rgba(4,9,20,0) 0%, rgba(4,9,20,0.22) 65%, rgba(4,9,20,0.62) 100%)',
        }}
      />

      {/* SVG Connector Line (rendered strictly in 'card' phase after camera stops & spotlight finishes) */}
      {tourPhase === 'card' && meta && (
        <svg className="pointer-events-none fixed inset-0 z-30 h-full w-full">
          <line
            ref={lineRef}
            stroke={isOffline ? '#ef4444' : meta.color}
            strokeWidth="2"
            strokeDasharray="6 4"
            strokeOpacity="0.9"
          />
          <circle
            ref={dotRef}
            r="6"
            fill={isOffline ? '#ef4444' : meta.color}
            stroke="#040914"
            strokeWidth="2"
          />
        </svg>
      )}

      {/* Step 3 & 4: Detail Card Reveal (STRICTLY ONLY when tourPhase === 'card') */}
      <AnimatePresence>
        {tourPhase === 'card' && meta && currentSensorId && (
          <motion.div
            ref={cardRef}
            key={currentSensorId}
            initial={{ opacity: 0, x: cardSide === 'right' ? 28 : -28, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: cardSide === 'right' ? 18 : -18, scale: 0.96 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className={`pointer-events-auto fixed top-[5.2rem] z-40 w-[23rem] max-w-[90vw] ${
              cardSide === 'right' ? 'right-[19.5rem]' : 'left-[21.5rem]'
            }`}
          >
            <div className="glass-panel rounded-2xl border border-teal-400/55 bg-slate-950/92 p-3.5 text-xs shadow-2xl">
              {/* Header: [ID] Sensor name + icon + status */}
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 border border-slate-700">
                    <SensorIcon id={currentSensorId} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950"
                        style={{ backgroundColor: isOffline ? '#94a3b8' : meta.color }}
                      >
                        {meta.id}
                      </span>
                      <h3 className="text-xs font-bold text-white truncate">{meta.name}</h3>
                    </div>
                    <span
                      className={`mt-1 inline-block rounded border px-1.5 py-0.2 text-[9px] font-bold ${statusBadgeClass}`}
                    >
                      {statusLabel}
                    </span>
                  </div>
                </div>

                {/* Live Value */}
                <div className={`text-right font-mono text-sm font-bold shrink-0 ${valueColorClass}`}>
                  {isOffline ? (
                    <span className="text-xs">OFFLINE / NO DATA</span>
                  ) : (
                    <>
                      {currentSensorId === 'S2' || currentSensorId === 'S6'
                        ? rawValue.toFixed(2)
                        : rawValue.toFixed(1)}{' '}
                      <span className="text-[10px] text-slate-400">{meta.unit}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="space-y-1.5 text-[11px] text-slate-300 mb-2">
                <div>
                  <span className="font-semibold text-slate-400">Measures: </span>
                  {meta.measures}
                </div>
                <div>
                  <span className="font-semibold text-teal-300">Why it matters: </span>
                  {meta.aquaticImportance}
                </div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 px-2 py-1.5 text-[10px]">
                  <span className="font-semibold text-cyan-300">Decision Engine Role: </span>
                  {meta.decisionEngineRole}
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div className="rounded bg-slate-900/60 px-2 py-1">
                    <span className="text-slate-400 block">Normal Range</span>
                    <span className="font-mono text-slate-100">{meta.normalRange}</span>
                  </div>
                  <div className="rounded bg-slate-900/60 px-2 py-1">
                    <span className="text-slate-400 block">Threshold</span>
                    <span className="font-mono text-amber-200">{currentThresholdText}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <Cpu className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">{meta.wiringInterface}</span>
                </div>
              </div>

              {/* Mini Live Chart (last 60 s) */}
              <div className="h-24 rounded-xl bg-slate-900/75 p-1.5 border border-slate-800 mb-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="timeLabel" tick={{ fontSize: 8, fill: '#94a3b8' }} minTickGap={22} />
                    <YAxis tick={{ fontSize: 8, fill: '#94a3b8' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#071022',
                        borderColor: meta.color,
                        borderRadius: '0.5rem',
                        fontSize: '10px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey={currentSensorId}
                      stroke={isOffline ? '#64748b' : meta.color}
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Hold Progress Bar */}
              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                <span>Sensor {stepIndex + 1} of {total}</span>
                <span>{paused ? 'Paused' : `Holding (${speed}x)`}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-teal-400 to-cyan-400 transition-[width] duration-75"
                  style={{ width: `${holdPct}%` }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Center Tour Controller HUD (Progress Dots + Controls) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[14.2rem] z-40 flex justify-center px-4">
        <div className="glass-panel pointer-events-auto flex flex-col items-center gap-2 rounded-2xl border border-cyan-400/45 bg-slate-950/90 px-4 py-2.5 shadow-2xl">
          {/* Phase + Progress Label */}
          <div className="flex w-full items-center justify-between gap-4 text-[11px]">
            <span className="flex items-center gap-1.5 font-bold text-cyan-300">
              <Compass className="h-3.5 w-3.5" />
              Sensor {stepIndex + 1} of {total}
              {meta ? ` — ${meta.id} ${meta.shortName}` : ''}
            </span>
            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] uppercase text-teal-200 border border-slate-700">
              {tourPhase === 'flying'
                ? '1. Flying In…'
                : tourPhase === 'spotlight'
                ? '2. Spotlight'
                : tourPhase === 'card'
                ? '3. Detail Card'
                : '4. Exiting…'}
            </span>
          </div>

          {/* Controls Row */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              onClick={tourPrev}
              className="flex items-center gap-0.5 rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-[11px] text-slate-200 hover:border-teal-400/50"
              title="Previous Sensor (Left Arrow)"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>

            <button
              onClick={toggleTourPaused}
              className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                paused
                  ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                  : 'bg-teal-500/20 border-teal-400/45 text-teal-100'
              }`}
              title="Play / Pause (Space)"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? 'Play' : 'Pause'}
            </button>

            <button
              onClick={tourNext}
              className="flex items-center gap-0.5 rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-[11px] text-slate-200 hover:border-teal-400/50"
              title="Next Sensor (Right Arrow)"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            <button
              onClick={tourNext}
              className="flex items-center gap-1 rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:text-white"
              title="Skip current step"
            >
              <SkipForward className="h-3 w-3" />
              Skip
            </button>

            {/* Speed Selector (1x, 1.5x, 2x) */}
            <div className="flex items-center rounded-lg bg-slate-900 p-0.5 border border-slate-700">
              {([1, 1.5, 2] as TourSpeed[]).map((spd) => (
                <button
                  key={spd}
                  onClick={() => setTourSpeed(spd)}
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    speed === spd
                      ? 'bg-cyan-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <button
              onClick={stopSensorTour}
              className="flex items-center gap-1 rounded-lg bg-rose-500/20 border border-rose-400/45 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30"
              title="Stop Tour (Esc)"
            >
              <Square className="h-3 w-3" />
              Stop
            </button>
          </div>

          {/* Clickable Progress Dots (S1..S9) */}
          <div className="flex items-center gap-1.5 pt-0.5">
            {visibleSensors.map((sid, idx) => {
              const activeDot = idx === stepIndex;
              const visited = idx < stepIndex;
              const sMeta = NODE_CATALOG[sid];
              return (
                <button
                  key={sid}
                  onClick={() => tourJumpTo(idx)}
                  title={`Jump to ${sid} ${sMeta.name}`}
                  className={`flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold transition border ${
                    activeDot
                      ? 'border-cyan-300 bg-cyan-400/25 text-white scale-105'
                      : visited
                      ? 'border-teal-500/40 bg-teal-500/15 text-teal-200'
                      : 'border-slate-700 bg-slate-900/70 text-slate-400 hover:text-white'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: sMeta.color }}
                  />
                  {sid}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
