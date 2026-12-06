import React, { useMemo, useState } from 'react';
import { Info, Waves, WifiOff } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, YAxis } from 'recharts';
import { NODE_CATALOG, SensorFaultMode, SensorId } from '../engine/sensorCatalog';
import { SimTelemetryPoint, formatSimClock } from '../engine/simulation';
import { Season, Thresholds, getEffectiveThresholds } from '../engine/thresholds';

export type SensorStatus = 'Normal' | 'Warning' | 'Critical' | 'Offline';

interface SensorCardProps {
  sensorId: SensorId;
  value: number;
  faultMode: SensorFaultMode;
  commLink: boolean;
  simTimeSec: number;
  history: SimTelemetryPoint[];
  thresholds: Thresholds;
  season: Season;
  onInspectIn3D?: (sensorId: SensorId) => void;
}

interface SensorEvaluation {
  status: SensorStatus;
  thresholdLabel: string;
  rangeMin: number;
  rangeMax: number;
  decimals: number;
}

function evaluateSensor(
  sensorId: SensorId,
  value: number,
  faultMode: SensorFaultMode,
  commLink: boolean,
  thresholds: Thresholds,
  season: Season
): SensorEvaluation {
  const eff = getEffectiveThresholds(thresholds, season);

  if (faultMode === 'OFFLINE' || !commLink) {
    return {
      status: 'Offline',
      thresholdLabel: getThresholdSummary(sensorId, thresholds, eff),
      rangeMin: 0,
      rangeMax: 100,
      decimals: sensorId === 'S2' || sensorId === 'S6' ? 2 : 1,
    };
  }

  let status: SensorStatus = 'Normal';
  let rangeMin = 0;
  let rangeMax = 100;
  let decimals = 1;

  switch (sensorId) {
    case 'S1':
      rangeMin = 0;
      rangeMax = 100;
      decimals = 1;
      if (value <= thresholds.reservoirSafeMin) status = 'Critical';
      else if (value <= thresholds.reservoirSafeMin + 12) status = 'Warning';
      break;
    case 'S2':
      rangeMin = 0;
      rangeMax = Math.max(4, thresholds.floodLevel + 0.6);
      decimals = 2;
      if (value >= thresholds.floodLevel || value < eff.minDownstreamLevel * 0.75) {
        status = 'Critical';
      } else if (value < eff.minDownstreamLevel || value >= thresholds.floodLevel * 0.88) {
        status = 'Warning';
      }
      break;
    case 'S3':
      rangeMin = 0;
      rangeMax = 65;
      decimals = 1;
      if (value < eff.minFlowRate * 0.72) status = 'Critical';
      else if (value < eff.minFlowRate) status = 'Warning';
      break;
    case 'S4':
      rangeMin = 0;
      rangeMax = 12;
      decimals = 2;
      if (value < eff.minDO * 0.75) status = 'Critical';
      else if (value < eff.minDO) status = 'Warning';
      break;
    case 'S5':
      rangeMin = 5;
      rangeMax = 40;
      decimals = 1;
      if (value >= 33 || value <= 10) status = 'Critical';
      else if (value >= 29 || value <= 13) status = 'Warning';
      break;
    case 'S6':
      rangeMin = 4.5;
      rangeMax = 10;
      decimals = 2;
      if (value < thresholds.phMin - 0.5 || value > thresholds.phMax + 0.5) status = 'Critical';
      else if (value < thresholds.phMin || value > thresholds.phMax) status = 'Warning';
      break;
    case 'S7':
      rangeMin = 0;
      rangeMax = 80;
      decimals = 1;
      if (value > thresholds.turbidityMax * 1.45) status = 'Critical';
      else if (value > thresholds.turbidityMax) status = 'Warning';
      break;
    case 'S8':
      rangeMin = 0;
      rangeMax = 100;
      decimals = 0;
      break;
    case 'S9':
      rangeMin = 0;
      rangeMax = Math.max(60, thresholds.floodRainMmH * 1.5);
      decimals = 1;
      if (value >= thresholds.floodRainMmH) status = 'Critical';
      else if (value >= thresholds.floodRainMmH * 0.65) status = 'Warning';
      break;
  }

  if (faultMode === 'DRIFT') {
    if (status === 'Normal') status = 'Warning';
  }

  return {
    status,
    thresholdLabel: getThresholdSummary(sensorId, thresholds, eff),
    rangeMin,
    rangeMax,
    decimals,
  };
}

function getThresholdSummary(
  sensorId: SensorId,
  thresholds: Thresholds,
  eff: ReturnType<typeof getEffectiveThresholds>
): string {
  switch (sensorId) {
    case 'S1':
      return `Safe min ${thresholds.reservoirSafeMin.toFixed(0)}%`;
    case 'S2':
      return `Min ${eff.minDownstreamLevel.toFixed(2)} m · Flood ${thresholds.floodLevel.toFixed(1)} m`;
    case 'S3':
      return `Min ${eff.minFlowRate.toFixed(1)} m³/s`;
    case 'S4':
      return `Min ${eff.minDO.toFixed(1)} mg/L`;
    case 'S5':
      return 'Target 15–28 °C';
    case 'S6':
      return `Range ${thresholds.phMin.toFixed(1)}–${thresholds.phMax.toFixed(1)} pH`;
    case 'S7':
      return `Max ${thresholds.turbidityMax.toFixed(0)} NTU`;
    case 'S8':
      return '0–100% travel';
    case 'S9':
      return `Alert ≥ ${thresholds.floodRainMmH.toFixed(0)} mm/h`;
  }
}

export const SensorCard: React.FC<SensorCardProps> = ({
  sensorId,
  value,
  faultMode,
  commLink,
  simTimeSec,
  history,
  thresholds,
  season,
  onInspectIn3D,
}) => {
  const meta = NODE_CATALOG[sensorId];
  const [popoverOpen, setPopoverOpen] = useState(false);

  const evalResult = evaluateSensor(
    sensorId,
    value,
    faultMode,
    commLink,
    thresholds,
    season
  );
  const isOffline = evalResult.status === 'Offline';

  const statusColors =
    evalResult.status === 'Normal'
      ? {
          color: 'var(--status-normal)',
          soft: 'var(--status-normal-soft)',
          stroke: '#16A34A',
        }
      : evalResult.status === 'Warning'
        ? {
            color: 'var(--status-warning)',
            soft: 'var(--status-warning-soft)',
            stroke: '#D97706',
          }
        : evalResult.status === 'Critical'
          ? {
              color: 'var(--status-critical)',
              soft: 'var(--status-critical-soft)',
              stroke: '#DC2626',
            }
          : {
              color: 'var(--status-offline)',
              soft: 'var(--status-offline-soft)',
              stroke: '#64748B',
            };

  const sparkData = useMemo(() => {
    if (isOffline) return [];
    const cutoff = simTimeSec - 60;
    const recent = history.filter((pt) => pt.ts >= cutoff);
    const slice = recent.length >= 2 ? recent : history.slice(-30);
    return slice.map((pt) => ({
      ts: pt.ts,
      val: pt[sensorId],
    }));
  }, [history, isOffline, sensorId, simTimeSec]);

  const clampedPct = Math.max(
    0,
    Math.min(
      100,
      ((value - evalResult.rangeMin) / Math.max(0.001, evalResult.rangeMax - evalResult.rangeMin)) *
        100
    )
  );

  return (
    <article
      className="saas-card relative flex flex-col justify-between p-4 transition-all"
      style={{
        backgroundColor: isOffline ? 'var(--status-offline-soft)' : 'var(--surface)',
        borderColor: isOffline
          ? 'var(--status-offline)'
          : evalResult.status === 'Critical'
            ? 'var(--status-critical)'
            : 'var(--border)',
      }}
      onMouseLeave={() => setPopoverOpen(false)}
    >
      {/* Card Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="inline-flex shrink-0 items-center justify-center rounded-lg px-2 py-0.5 text-xs font-bold tabular-nums"
            style={{
              backgroundColor: isOffline ? 'var(--surface)' : 'var(--accent-soft)',
              color: isOffline ? 'var(--status-offline)' : 'var(--accent)',
            }}
          >
            {sensorId}
          </span>
          <h3
            className="truncate text-sm font-semibold"
            style={{ color: isOffline ? 'var(--status-offline)' : 'var(--text)' }}
            title={meta.name}
          >
            {meta.shortName}
          </h3>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
            style={{
              backgroundColor: statusColors.soft,
              color: statusColors.color,
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: statusColors.color }}
            />
            {evalResult.status}
          </span>

          <button
            type="button"
            onClick={() => setPopoverOpen((p) => !p)}
            onMouseEnter={() => setPopoverOpen(true)}
            aria-label={`Details for ${sensorId} ${meta.name}`}
            aria-expanded={popoverOpen}
            className="flex h-6 w-6 items-center justify-center rounded-lg border transition-colors"
            style={{
              backgroundColor: 'var(--surface-muted)',
              borderColor: 'var(--border)',
              color: 'var(--muted)',
            }}
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Live Value + Sparkline */}
      {isOffline ? (
        <div
          className="my-4 flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed py-5 text-center"
          style={{
            borderColor: 'var(--status-offline)',
            backgroundColor: 'var(--surface)',
          }}
        >
          <WifiOff className="h-5 w-5" style={{ color: 'var(--status-offline)' }} />
          <div
            className="text-xs font-bold tracking-wide"
            style={{ color: 'var(--status-offline)' }}
          >
            OFFLINE / NO DATA
          </div>
          <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
            {!commLink ? 'LoRa/GSM link lost' : 'Sensor signal interrupted'}
          </div>
        </div>
      ) : (
        <div className="my-3 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span
                className="text-2xl font-bold tracking-tight tabular-nums"
                style={{ color: 'var(--text)' }}
              >
                {Number.isFinite(value) ? value.toFixed(evalResult.decimals) : '--'}
              </span>
              <span className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                {meta.unit}
              </span>
            </div>
            {faultMode === 'DRIFT' && (
              <div
                className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide"
                style={{ color: 'var(--status-warning)' }}
              >
                Fault: noisy / drifting signal
              </div>
            )}
          </div>

          <div className="h-11 w-24 shrink-0" aria-hidden="true">
            {sparkData.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkData}>
                  <YAxis domain={['auto', 'auto']} hide />
                  <Line
                    type="monotone"
                    dataKey="val"
                    stroke={statusColors.stroke}
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div
                className="flex h-full items-center justify-center text-[10px]"
                style={{ color: 'var(--muted)' }}
              >
                Sampling...
              </div>
            )}
          </div>
        </div>
      )}

      {/* Range Bar */}
      <div className="space-y-1.5">
        <div
          className="h-1.5 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--surface-muted)' }}
        >
          {!isOffline && (
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${clampedPct}%`,
                backgroundColor: statusColors.color,
              }}
            />
          )}
        </div>

        <div
          className="flex items-center justify-between gap-2 text-[11px]"
          style={{ color: 'var(--muted)' }}
        >
          <span className="truncate">{evalResult.thresholdLabel}</span>
          <span className="shrink-0 tabular-nums">
            {isOffline ? 'No update' : formatSimClock(simTimeSec)}
          </span>
        </div>
      </div>

      {/* Hover / Click Popover */}
      {popoverOpen && (
        <div
          role="dialog"
          aria-label={`${meta.name} details`}
          className="absolute left-3 right-3 top-12 z-30 rounded-2xl border p-3.5 shadow-xl"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
              {sensorId} &middot; {meta.name}
            </span>
            <Waves className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
          </div>
          <dl className="mt-2 space-y-1.5 text-[11px]">
            <div>
              <dt className="font-semibold" style={{ color: 'var(--text)' }}>
                What it measures
              </dt>
              <dd style={{ color: 'var(--muted)' }}>{meta.measures}</dd>
            </div>
            <div>
              <dt className="font-semibold" style={{ color: 'var(--text)' }}>
                Why it matters for aquatic life
              </dt>
              <dd style={{ color: 'var(--muted)' }}>{meta.aquaticImportance}</dd>
            </div>
            <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
              <span style={{ color: 'var(--muted)' }}>Normal: {meta.normalRange}</span>
              {onInspectIn3D && (
                <button
                  type="button"
                  onClick={() => {
                    setPopoverOpen(false);
                    onInspectIn3D(sensorId);
                  }}
                  className="font-semibold"
                  style={{ color: 'var(--accent)' }}
                >
                  View in 3D &rarr;
                </button>
              )}
            </div>
          </dl>
        </div>
      )}
    </article>
  );
};
