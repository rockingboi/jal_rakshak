import { useEffect, useState } from 'react';

export type ThemePreference = 'auto' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'jalraksha_theme_pref';

/**
 * Pure function deciding light vs dark based on local hour and sunrise/sunset bounds.
 * Light from sunriseHour (default 06:00) inclusive to sunsetHour (default 18:00) exclusive.
 */
export function resolveTimeTheme(
  hour: number,
  sunriseHour = 6,
  sunsetHour = 18
): ResolvedTheme {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  if (sunriseHour < sunsetHour) {
    return normalized >= sunriseHour && normalized < sunsetHour ? 'light' : 'dark';
  }
  // Handle wrapped edge case gracefully
  return normalized >= sunriseHour || normalized < sunsetHour ? 'light' : 'dark';
}

export function readStoredThemePreference(): ThemePreference {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'auto' || raw === 'light' || raw === 'dark') {
      return raw;
    }
  } catch {
    // Ignore storage errors (private browsing / sandboxed iframes)
  }
  return 'auto';
}

export function saveThemePreference(pref: ThemePreference): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // Ignore storage errors
  }
}

export interface UseTimeThemeOptions {
  sunriseHour?: number;
  sunsetHour?: number;
  /** Optional dev override hour (0-23) for testing day/night transitions */
  fakeHour?: number | null;
}

export function useTimeTheme(options: UseTimeThemeOptions = {}) {
  const { sunriseHour = 6, sunsetHour = 18, fakeHour = null } = options;

  const [preference, setPreferenceState] = useState<ThemePreference>(() =>
    readStoredThemePreference()
  );
  const [currentHour, setCurrentHour] = useState<number>(() =>
    fakeHour !== null ? fakeHour : new Date().getHours()
  );

  // Sync fakeHour immediately when dev control changes
  useEffect(() => {
    setCurrentHour(fakeHour !== null ? fakeHour : new Date().getHours());
  }, [fakeHour]);

  // Re-check local time every 60 seconds
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (fakeHour === null) {
        setCurrentHour(new Date().getHours());
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [fakeHour]);

  const resolvedTheme: ResolvedTheme =
    preference === 'auto'
      ? resolveTimeTheme(currentHour, sunriseHour, sunsetHour)
      : preference;

  // Apply/remove "dark" class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    saveThemePreference(next);
  };

  return {
    preference,
    setPreference,
    resolvedTheme,
    currentHour,
  };
}
