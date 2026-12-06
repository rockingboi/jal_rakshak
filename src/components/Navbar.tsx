import React, { useState } from 'react';
import { Bell, BatteryCharging, Radio, WifiOff } from 'lucide-react';
import { PageId } from '../hooks/usePageRoute';
import { useSimStore } from '../store/useSimStore';
import { ThemeToggle } from '../theme/ThemeToggle';
import { ResolvedTheme, ThemePreference } from '../theme/useTimeTheme';

interface NavbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  preference: ThemePreference;
  setPreference: (pref: ThemePreference) => void;
  resolvedTheme: ResolvedTheme;
}

const NAV_LINKS: { id: PageId; label: string }[] = [
  { id: 'sensors', label: 'Sensors' },
  { id: 'decision', label: 'Decision Control' },
  { id: 'simulation', label: 'Simulation' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  onNavigate,
  preference,
  setPreference,
  resolvedTheme,
}) => {
  const mode = useSimStore((s) => s.sim.mode);
  const commLink = useSimStore((s) => s.sim.commLink);
  const batteryLevel = useSimStore((s) => s.sim.batteryLevel);
  const floodStatus = useSimStore((s) => s.sim.floodStatus);
  const sensorFaults = useSimStore((s) => s.sim.sensorFaults);
  const reservoirLevel = useSimStore((s) => s.sim.reservoirLevel);
  const reservoirSafeMin = useSimStore((s) => s.thresholds.reservoirSafeMin);
  const events = useSimStore((s) => s.events);
  const [bellOpen, setBellOpen] = useState(false);

  const hasOfflineSensor = Object.values(sensorFaults).some((f) => f === 'OFFLINE');
  const alertCount =
    (floodStatus ? 1 : 0) +
    (!commLink ? 1 : 0) +
    (hasOfflineSensor ? 1 : 0) +
    (reservoirLevel <= reservoirSafeMin ? 1 : 0);

  const handleNavClick = (id: PageId) => {
    setBellOpen(false);
    onNavigate(id);
  };

  const modeBadgeStyle =
    mode === 'AUTO'
      ? {
          backgroundColor: 'var(--status-normal-soft)',
          color: 'var(--status-normal)',
          borderColor: 'var(--status-normal)',
        }
      : mode === 'MANUAL'
        ? {
            backgroundColor: 'var(--accent-soft)',
            color: 'var(--accent)',
            borderColor: 'var(--accent)',
          }
        : {
            backgroundColor: 'var(--status-critical-soft)',
            color: 'var(--status-critical)',
            borderColor: 'var(--status-critical)',
          };

  const recentAlerts = events
    .filter((e) => e.severity !== 'info')
    .slice(0, 5);

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor:
          resolvedTheme === 'dark' ? 'rgba(11, 18, 32, 0.88)' : 'rgba(247, 250, 252, 0.88)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <a
          href="#/sensors"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('sensors');
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent)',
              color: 'var(--accent)',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 5v14M20 5v14M7 9h10M7 13h10"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M3 17.5c2.2 0 2.8-1.5 4.5-1.5s2.3 1.5 4.5 1.5 2.8-1.5 4.5-1.5 2.3 1.5 4.5 1.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div>
            <div className="text-sm font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
              JalRaksha
            </div>
            <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
              Automated E-Flow Gate Monitor
            </div>
          </div>
        </a>

        {/* Page Navigation */}
        <nav aria-label="Primary pages" className="order-3 flex w-full items-center justify-center gap-1 pt-1 md:order-none md:w-auto md:pt-0">
          {NAV_LINKS.map((link) => {
            const isActive = activePage === link.id;
            return (
              <button
                key={link.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNavClick(link.id)}
                className="flex-1 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors md:flex-initial"
                style={{
                  backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                  color: isActive ? 'var(--accent)' : 'var(--muted)',
                }}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Status telemetry + Theme Toggle */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
            style={modeBadgeStyle}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: 'currentColor' }}
            />
            {mode}
          </span>

          <span
            className="hidden items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-medium sm:inline-flex"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: commLink ? 'var(--text)' : 'var(--status-critical)',
            }}
            title="LoRa / GSM Telemetry Link"
          >
            {commLink ? (
              <Radio className="h-3.5 w-3.5" style={{ color: 'var(--status-normal)' }} />
            ) : (
              <WifiOff className="h-3.5 w-3.5" style={{ color: 'var(--status-critical)' }} />
            )}
            <span>LoRa/GSM {commLink ? 'Online' : 'Lost'}</span>
          </span>

          <span
            className="hidden items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-medium tabular-nums lg:inline-flex"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: batteryLevel < 25 ? 'var(--status-critical)' : 'var(--text)',
            }}
            title="Solar Battery Reserve"
          >
            <BatteryCharging className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            {batteryLevel.toFixed(0)}%
          </span>

          {/* Alert Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setBellOpen((o) => !o)}
              aria-label="Toggle active alerts"
              className="relative flex h-8 w-8 items-center justify-center rounded-xl border transition-colors"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: alertCount > 0 ? 'var(--status-critical)' : 'var(--border)',
                color: alertCount > 0 ? 'var(--status-critical)' : 'var(--muted)',
              }}
            >
              <Bell className="h-4 w-4" />
              {alertCount > 0 && (
                <span
                  className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                  style={{ backgroundColor: 'var(--status-critical)' }}
                >
                  {alertCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <div
                className="absolute right-0 mt-2 w-72 rounded-2xl border p-3 shadow-lg z-50"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                }}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
                    Recent Alerts
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      handleNavClick('decision');
                    }}
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--accent)' }}
                  >
                    View Event Log
                  </button>
                </div>
                {recentAlerts.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>
                    No recent warnings or faults.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {recentAlerts.map((evt) => (
                      <li
                        key={evt.id}
                        className="rounded-xl border p-2 text-[11px]"
                        style={{
                          backgroundColor: 'var(--surface-muted)',
                          borderColor: 'var(--border)',
                          color: 'var(--text)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold">
                          <span
                            style={{
                              color:
                                evt.severity === 'critical'
                                  ? 'var(--status-critical)'
                                  : 'var(--status-warning)',
                            }}
                          >
                            {evt.ruleId}
                          </span>
                          <span className="tabular-nums" style={{ color: 'var(--muted)' }}>
                            {evt.timeLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 leading-snug" style={{ color: 'var(--muted)' }}>
                          {evt.message}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <ThemeToggle
            preference={preference}
            onChange={setPreference}
          />
        </div>
      </div>
    </header>
  );
};
