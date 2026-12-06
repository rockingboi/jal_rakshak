import React, { useEffect, useRef, useState } from 'react';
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
import { TOUR_HOLD_DURATION_SEC, TourSpeed, useSimStore } from '../store/useSimStore';

function SensorIcon({ id }: { id: SensorId }) {
  switch (id) {
    case 'S1':
    case 'S2':
      return <Waves className="h-4 w-4" style={{ color: 'var(--accent)' }} />;
    case 'S3':
      return <Gauge className="h-4 w-4" style={{ color: 'var(--accent)' }} />;
    case 'S4':
      return <Droplets className="h-4 w-4" style={{ color: 'var(--status-normal)' }} />;
    case 'S5':
      return <Thermometer className="h-4 w-4" style={{ color: 'var(--status-warning)' }} />;
    case 'S6':
    case 'S7':
      return <Activity className="h-4 w-4" style={{ color: 'var(--accent)' }} />;
    case 'S8':
      return <Sliders className="h-4 w-4" style={{ color: 'var(--accent)' }} />;
    case 'S9':
      return <CloudRain className="h-4 w-4" style={{ color: 'var(--accent)' }} />;
  }
}

export const SensorTourOverlay: React.FC = () => {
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

  const svgRef = useRef<SVGSVGElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGLineElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const [cardSide, setCardSide] = useState<'left' | 'right'>('right');

  const { tourPhase, paused, speed, stepIndex, phaseElapsedSec, currentSensorId } = sensorTour;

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

  useEffect(() => {
    if (tourPhase !== 'card') return;
    let rafId = 0;

    const updateLine = () => {
      const svgRect = svgRef.current?.getBoundingClientRect();
      const width = svgRect?.width ?? 900;
      const height = svgRect?.height ?? 600;
      const rootStyle = document.documentElement.style;
      const sx = parseFloat(rootStyle.getPropertyValue('--tour-sx') || `${width * 0.5}`);
      const sy = parseFloat(rootStyle.getPropertyValue('--tour-sy') || `${height * 0.45}`);

      const desiredSide: 'left' | 'right' = sx < width * 0.5 ? 'right' : 'left';
      setCardSide((prev) => (prev !== desiredSide ? desiredSide : prev));

      if (cardRef.current && lineRef.current && dotRef.current && svgRect) {
        const rect = cardRef.current.getBoundingClientRect();
        const x1 = (desiredSide === 'right' ? rect.left : rect.right) - svgRect.left;
        const y1 = rect.top - svgRect.top + rect.height * 0.38;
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

  if (tourPhase === 'complete') {
    return (
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-30 flex justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="pointer-events-auto flex flex-wrap items-center gap-4 rounded-2xl border px-5 py-3 shadow-2xl"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--accent)',
            color: 'var(--text)',
          }}
        >
          <div>
            <div className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--accent)' }}>
              <Compass className="h-4 w-4" />
              Tour Complete
            </div>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              Inspected all {total} sensors ({visibleSensors[0]}–{visibleSensors[total - 1]}) and
              returned to Overview.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={startSensorTour}
              className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart Tour
            </button>
            <button
              type="button"
              onClick={stopSensorTour}
              className="rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--surface-muted)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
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
  const isOffline = fault === 'OFFLINE' || !sim.commLink;
  const isDrift = fault === 'DRIFT';

  const statusLabel = isOffline
    ? 'OFFLINE / NO DATA'
    : isDrift
      ? 'NOISY / DRIFT'
      : 'ONLINE';

  const statusColor = isOffline
    ? 'var(--status-critical)'
    : isDrift
      ? 'var(--status-warning)'
      : 'var(--status-normal)';

  const statusSoft = isOffline
    ? 'var(--status-critical-soft)'
    : isDrift
      ? 'var(--status-warning-soft)'
      : 'var(--status-normal-soft)';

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
      {/* Spotlight Scene Dimming Vignette inside 3D canvas */}
      <div
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-500"
        style={{
          opacity: showDimSpotlight ? 1 : 0,
          background:
            'radial-gradient(circle 190px at var(--tour-sx, 50%) var(--tour-sy, 50%), rgba(4,9,20,0) 0%, rgba(4,9,20,0.2) 65%, rgba(4,9,20,0.58) 100%)',
        }}
      />

      {/* SVG Connector Line (rendered strictly in 'card' phase after camera stops) */}
      {tourPhase === 'card' && meta && (
        <svg ref={svgRef} className="pointer-events-none absolute inset-0 z-20 h-full w-full">
          <line
            ref={lineRef}
            stroke={isOffline ? '#ef4444' : meta.color}
            strokeWidth="2"
            strokeDasharray="6 4"
            strokeOpacity="0.95"
          />
          <circle
            ref={dotRef}
            r="6"
            fill={isOffline ? '#ef4444' : meta.color}
            stroke="var(--surface)"
            strokeWidth="2"
          />
        </svg>
      )}

      {/* Card Reveal (rendered strictly when tourPhase === 'card') */}
      <AnimatePresence>
        {tourPhase === 'card' && meta && currentSensorId && (
          <motion.div
            ref={cardRef}
            key={currentSensorId}
            initial={{ opacity: 0, x: cardSide === 'right' ? 24 : -24, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: cardSide === 'right' ? 16 : -16, scale: 0.96 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className={`pointer-events-auto absolute top-4 z-30 w-[22rem] max-w-[calc(100%-2rem)] ${
              cardSide === 'right' ? 'right-4' : 'left-4 md:left-64'
            }`}
          >
            <div
              className="rounded-2xl border p-4 text-xs shadow-2xl"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: isOffline ? 'var(--status-critical)' : 'var(--accent)',
                color: 'var(--text)',
              }}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: 'var(--surface-muted)',
                      borderColor: 'var(--border)',
                    }}
                  >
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
                      <h3 className="truncate text-xs font-bold" style={{ color: 'var(--text)' }}>
                        {meta.name}
                      </h3>
                    </div>
                    <span
                      className="mt-1 inline-block rounded px-1.5 py-0.5 text-[9px] font-bold"
                      style={{ backgroundColor: statusSoft, color: statusColor }}
                    >
                      {statusLabel}
                    </span>
                  </div>
                </div>

                <div
                  className="shrink-0 text-right font-mono text-sm font-bold tabular-nums"
                  style={{ color: isOffline ? 'var(--status-critical)' : 'var(--accent)' }}
                >
                  {isOffline ? (
                    <span className="text-xs">OFFLINE / NO DATA</span>
                  ) : (
                    <>
                      {currentSensorId === 'S2' || currentSensorId === 'S6'
                        ? rawValue.toFixed(2)
                        : rawValue.toFixed(1)}{' '}
                      <span className="text-[10px]" style={{ color: 'var(--muted)' }}>
                        {meta.unit}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="mb-2 space-y-1.5 text-[11px]" style={{ color: 'var(--muted)' }}>
                <div>
                  <strong style={{ color: 'var(--text)' }}>Measures: </strong>
                  {meta.measures}
                </div>
                <div>
                  <strong style={{ color: 'var(--accent)' }}>Why it matters: </strong>
                  {meta.aquaticImportance}
                </div>
                <div
                  className="rounded-lg border px-2 py-1.5 text-[10px]"
                  style={{
                    backgroundColor: 'var(--surface-muted)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <strong style={{ color: 'var(--text)' }}>Decision Role: </strong>
                  {meta.decisionEngineRole}
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div
                    className="rounded px-2 py-1 border"
                    style={{
                      backgroundColor: 'var(--surface-muted)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    <span className="block" style={{ color: 'var(--muted)' }}>
                      Normal Range
                    </span>
                    <span className="font-mono font-semibold" style={{ color: 'var(--text)' }}>
                      {meta.normalRange}
                    </span>
                  </div>
                  <div
                    className="rounded px-2 py-1 border"
                    style={{
                      backgroundColor: 'var(--surface-muted)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    <span className="block" style={{ color: 'var(--muted)' }}>
                      Threshold
                    </span>
                    <span className="font-mono font-semibold" style={{ color: 'var(--text)' }}>
                      {currentThresholdText}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-[10px]">
                  <Cpu className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span className="truncate">{meta.wiringInterface}</span>
                </div>
              </div>

              {!isOffline && (
                <div
                  className="mb-2 h-24 rounded-xl border p-1.5"
                  style={{
                    backgroundColor: 'var(--surface-muted)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis
                        dataKey="timeLabel"
                        tick={{ fontSize: 8, fill: 'var(--muted)' }}
                        minTickGap={22}
                      />
                      <YAxis tick={{ fontSize: 8, fill: 'var(--muted)' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          borderRadius: '0.5rem',
                          color: 'var(--text)',
                          fontSize: '10px',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey={currentSensorId}
                        stroke={meta.color}
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="mb-1 flex items-center justify-between text-[10px]" style={{ color: 'var(--muted)' }}>
                <span>
                  Sensor {stepIndex + 1} of {total}
                </span>
                <span>{paused ? 'Paused' : `Holding (${speed}x)`}</span>
              </div>
              <div
                className="h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--surface-muted)' }}
              >
                <div
                  className="h-full transition-[width] duration-75"
                  style={{ width: `${holdPct}%`, backgroundColor: 'var(--accent)' }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Tour Controls inside 3D container */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center px-3">
        <div
          className="pointer-events-auto flex flex-col items-center gap-2 rounded-2xl border px-4 py-2.5 shadow-xl"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
            color: 'var(--text)',
          }}
        >
          <div className="flex w-full items-center justify-between gap-4 text-[11px]">
            <span className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--accent)' }}>
              <Compass className="h-3.5 w-3.5" />
              Sensor {stepIndex + 1} of {total}
              {meta ? ` — ${meta.id} ${meta.shortName}` : ''}
            </span>
            <span
              className="rounded border px-2 py-0.5 font-mono text-[10px] uppercase"
              style={{
                backgroundColor: 'var(--surface-muted)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              {tourPhase === 'flying'
                ? '1. Flying In…'
                : tourPhase === 'spotlight'
                  ? '2. Spotlight'
                  : tourPhase === 'card'
                    ? '3. Detail Card'
                    : '4. Exiting…'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={tourPrev}
              className="flex items-center gap-0.5 rounded-lg border px-2 py-1 text-[11px]"
              style={{
                backgroundColor: 'var(--surface-muted)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
              title="Previous Sensor (Left Arrow)"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>

            <button
              type="button"
              onClick={toggleTourPaused}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white"
              style={{ backgroundColor: 'var(--accent)' }}
              title="Play / Pause (Space)"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? 'Play' : 'Pause'}
            </button>

            <button
              type="button"
              onClick={tourNext}
              className="flex items-center gap-0.5 rounded-lg border px-2 py-1 text-[11px]"
              style={{
                backgroundColor: 'var(--surface-muted)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
              title="Next Sensor (Right Arrow)"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={tourNext}
              className="flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px]"
              style={{
                backgroundColor: 'var(--surface-muted)',
                borderColor: 'var(--border)',
                color: 'var(--muted)',
              }}
              title="Skip current step"
            >
              <SkipForward className="h-3 w-3" />
              Skip
            </button>

            <div
              className="flex items-center rounded-lg border p-0.5"
              style={{
                backgroundColor: 'var(--surface-muted)',
                borderColor: 'var(--border)',
              }}
            >
              {([1, 1.5, 2] as TourSpeed[]).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setTourSpeed(spd)}
                  className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold"
                  style={{
                    backgroundColor: speed === spd ? 'var(--accent)' : 'transparent',
                    color: speed === spd ? '#ffffff' : 'var(--muted)',
                  }}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={stopSensorTour}
              className="flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--status-critical-soft)',
                borderColor: 'var(--status-critical)',
                color: 'var(--status-critical)',
              }}
              title="Stop Tour (Esc)"
            >
              <Square className="h-3 w-3" />
              Stop
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
            {visibleSensors.map((sid, idx) => {
              const activeDot = idx === stepIndex;
              const visited = idx < stepIndex;
              const sMeta = NODE_CATALOG[sid];
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => tourJumpTo(idx)}
                  title={`Jump to ${sid} ${sMeta.name}`}
                  className="flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold transition"
                  style={{
                    backgroundColor: activeDot
                      ? 'var(--accent)'
                      : visited
                        ? 'var(--accent-soft)'
                        : 'var(--surface-muted)',
                    borderColor: activeDot || visited ? 'var(--accent)' : 'var(--border)',
                    color: activeDot
                      ? '#ffffff'
                      : visited
                        ? 'var(--accent)'
                        : 'var(--muted)',
                  }}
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
};
