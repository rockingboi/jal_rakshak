import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Compass, Cpu, Eye, EyeOff, Sparkles } from 'lucide-react';
import { CameraPreset, useSimStore } from '../store/useSimStore';
import { SensorDetailDrawer } from '../components/SensorDetailDrawer';
import { SensorHoverTooltip } from '../components/SensorHoverTooltip';
import { SensorLegend } from '../components/SensorLegend';
import { SensorTourOverlay } from '../components/SensorTourOverlay';

const LazyScene = lazy(() =>
  import('../scene/Scene').then((mod) => ({ default: mod.Scene }))
);

const PRESET_BUTTONS: { id: CameraPreset; label: string }[] = [
  { id: 'OVERVIEW', label: 'Overview' },
  { id: 'DAM_GATE', label: 'Dam & Gate' },
  { id: 'FISH_VIEW', label: 'Downstream Fish View' },
  { id: 'CONTROL_ROOM', label: 'Control Room' },
  { id: 'SENSOR_TOUR', label: 'Sensor Tour' },
];

export const SimulationSection: React.FC = () => {
  const cameraPreset = useSimStore((s) => s.cameraPreset);
  const showLabels = useSimStore((s) => s.showLabels);
  const lowGraphics = useSimStore((s) => s.lowGraphics);
  const sensorTourActive = useSimStore((s) => s.sensorTour.active);
  const setCameraPreset = useSimStore((s) => s.setCameraPreset);
  const toggleLabels = useSimStore((s) => s.toggleLabels);
  const toggleLowGraphics = useSimStore((s) => s.toggleLowGraphics);
  const setLowGraphics = useSimStore((s) => s.setLowGraphics);

  const [inView, setInView] = useState(true);

  // Default to Low Graphics on small mobile screens
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setLowGraphics(true);
    }
  }, [setLowGraphics]);

  // Pause WebGL Canvas loop when document tab is hidden or element is scrolled off-screen
  useEffect(() => {
    const onVisibility = () => setInView(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return (
    <section
      id="simulation"
      aria-labelledby="simulation-heading"
      className="py-6 sm:py-8"
    >
      <div className="mx-auto max-w-[1280px] space-y-4 px-4 sm:px-6">
        {/* Section Header + Camera Controls */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2
              id="simulation-heading"
              className="text-xl font-bold tracking-tight"
              style={{ color: 'var(--text)' }}
            >
              Live 3D Simulation
            </h2>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              Interactive procedural dam, sluice gate, fish habitat, and sensor-to-cloud data flow synchronized with live store state.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Camera Preset Buttons */}
            <div
              className="flex flex-wrap items-center gap-1 rounded-xl border p-1"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              role="group"
              aria-label="Camera presets"
            >
              {PRESET_BUTTONS.map((preset) => {
                const isActive =
                  preset.id === 'SENSOR_TOUR'
                    ? sensorTourActive
                    : cameraPreset === preset.id && !sensorTourActive;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setCameraPreset(preset.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors"
                    style={{
                      backgroundColor: isActive ? 'var(--accent)' : 'transparent',
                      color: isActive ? '#ffffff' : 'var(--text)',
                    }}
                  >
                    {preset.id === 'SENSOR_TOUR' && <Compass className="h-3.5 w-3.5" />}
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Show/Hide Labels Toggle */}
            <button
              type="button"
              onClick={toggleLabels}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors"
              style={{
                backgroundColor: showLabels ? 'var(--accent-soft)' : 'var(--surface)',
                borderColor: showLabels ? 'var(--accent)' : 'var(--border)',
                color: showLabels ? 'var(--accent)' : 'var(--text)',
              }}
            >
              {showLabels ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {showLabels ? 'Hide Labels' : 'Show Labels'}
            </button>

            {/* Low Graphics Toggle */}
            <button
              type="button"
              onClick={toggleLowGraphics}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors"
              style={{
                backgroundColor: lowGraphics ? 'var(--accent-soft)' : 'var(--surface)',
                borderColor: lowGraphics ? 'var(--accent)' : 'var(--border)',
                color: lowGraphics ? 'var(--accent)' : 'var(--text)',
              }}
            >
              {lowGraphics ? (
                <Cpu className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Low Graphics: {lowGraphics ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        {/* Full-Page Interactive 3D Canvas Wrapper */}
        <div
          className="relative h-[62vh] min-h-[460px] w-full overflow-hidden rounded-2xl border shadow-sm md:h-[calc(100vh-14.5rem)] md:min-h-[560px] md:max-h-[820px]"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
          }}
        >
          <Suspense
            fallback={
              <div
                className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm"
                style={{ color: 'var(--muted)' }}
              >
                <div
                  className="h-6 w-6 animate-spin rounded-full border-2 border-t-transparent"
                  style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                />
                <span>Initializing 3D Digital Twin...</span>
              </div>
            }
          >
            <LazyScene inView={inView} />
          </Suspense>

          {/* Embedded Scene Overlays */}
          <div className="pointer-events-none absolute left-3 top-3 z-20">
            <SensorLegend />
          </div>

          <SensorHoverTooltip />
          <SensorDetailDrawer />
          <SensorTourOverlay />
        </div>
      </div>
    </section>
  );
};
