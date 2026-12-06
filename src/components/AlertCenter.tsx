import React from 'react';
import { AlertTriangle, RotateCcw, WifiOff, X } from 'lucide-react';
import { SENSOR_IDS } from '../engine/sensorCatalog';
import { useSimStore } from '../store/useSimStore';

export const AlertCenter: React.FC = () => {
  const sim = useSimStore((s) => s.sim);
  const thresholds = useSimStore((s) => s.thresholds);
  const toasts = useSimStore((s) => s.toasts);
  const dismissToast = useSimStore((s) => s.dismissToast);
  const restoreAllSensorsAndComms = useSimStore((s) => s.restoreAllSensorsAndComms);
  const applyScenario = useSimStore((s) => s.applyScenario);

  const faultedSensors = SENSOR_IDS.filter((id) => sim.sensorFaults[id] !== 'OK');
  const isReservoirLow = sim.reservoirLevel <= thresholds.reservoirSafeMin;

  const activeBanners: { id: string; text: string; actionLabel?: string; onAction?: () => void }[] =
    [];

  if (!sim.commLink) {
    activeBanners.push({
      id: 'comms',
      text: 'LoRa / GSM communication link lost -> FAIL_SAFE engaged, gate frozen.',
      actionLabel: 'Restore Link',
      onAction: restoreAllSensorsAndComms,
    });
  }
  if (faultedSensors.length > 0) {
    activeBanners.push({
      id: 'sensors',
      text: `Sensor fault on ${faultedSensors.join(', ')} -> FAIL_SAFE engaged.`,
      actionLabel: 'Restore Sensors',
      onAction: restoreAllSensorsAndComms,
    });
  }
  if (sim.floodStatus || sim.downstreamLevel >= thresholds.floodLevel) {
    activeBanners.push({
      id: 'flood',
      text: `Flood alert active (S2 ${sim.downstreamLevel.toFixed(2)} m, S9 ${sim.rainRateMmH.toFixed(0)} mm/h) -> Gate closed for safety.`,
      actionLabel: 'Normalize Flow',
      onAction: () => applyScenario('NORMAL'),
    });
  }
  if (isReservoirLow) {
    activeBanners.push({
      id: 'reservoir',
      text: `Reservoir level (${sim.reservoirLevel.toFixed(1)}%) <= safe minimum (${thresholds.reservoirSafeMin}%) -> Water release stopped.`,
    });
  }

  return (
    <>
      {activeBanners.length > 0 && (
        <div
          role="region"
          aria-label="Critical system alerts"
          className="border-b"
          style={{
            backgroundColor: 'var(--status-critical-soft)',
            borderColor: 'var(--status-critical)',
          }}
        >
          <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-2.5 sm:px-6">
            {activeBanners.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-medium" style={{ color: 'var(--status-critical)' }}>
                  {b.id === 'comms' ? (
                    <WifiOff className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{b.text}</span>
                </div>
                {b.actionLabel && b.onAction && (
                  <button
                    type="button"
                    onClick={b.onAction}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white"
                    style={{ backgroundColor: 'var(--status-critical)' }}
                  >
                    <RotateCcw className="h-3 w-3" />
                    {b.actionLabel}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Floating Toasts */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
        >
          {toasts.map((toast) => {
            const accent =
              toast.severity === 'critical'
                ? 'var(--status-critical)'
                : toast.severity === 'warning'
                  ? 'var(--status-warning)'
                  : 'var(--accent)';
            return (
              <div
                key={toast.id}
                className="saas-card flex items-start justify-between gap-2 border-l-4 p-3 shadow-lg"
                style={{
                  borderLeftColor: accent,
                }}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
                    {toast.title}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug" style={{ color: 'var(--muted)' }}>
                    {toast.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="shrink-0 rounded-lg p-1"
                  style={{ color: 'var(--muted)' }}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};
