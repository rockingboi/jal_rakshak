import { describe, expect, it } from 'vitest';
import { resolveTimeTheme } from './useTimeTheme';

describe('resolveTimeTheme', () => {
  it('returns light during daytime (06:00 through 17:59)', () => {
    expect(resolveTimeTheme(6)).toBe('light');
    expect(resolveTimeTheme(12.5)).toBe('light');
    expect(resolveTimeTheme(17)).toBe('light');
    expect(resolveTimeTheme(17.99)).toBe('light');
  });

  it('returns dark at night (18:00 through 05:59)', () => {
    expect(resolveTimeTheme(18)).toBe('dark');
    expect(resolveTimeTheme(23)).toBe('dark');
    expect(resolveTimeTheme(0)).toBe('dark');
    expect(resolveTimeTheme(5)).toBe('dark');
    expect(resolveTimeTheme(5.99)).toBe('dark');
  });

  it('supports custom sunrise and sunset hours', () => {
    expect(resolveTimeTheme(7, 7, 19)).toBe('light');
    expect(resolveTimeTheme(6, 7, 19)).toBe('dark');
    expect(resolveTimeTheme(18, 7, 19)).toBe('light');
    expect(resolveTimeTheme(19, 7, 19)).toBe('dark');
  });
});
