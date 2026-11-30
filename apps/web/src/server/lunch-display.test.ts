import { describe, expect, it } from 'vitest';
import { lunchDayName } from './lunch-display.ts';

describe('lunchDayName', () => {
  it('names a school day with its date, starting with a capital in every language', () => {
    expect(lunchDayName('2026-12-03', 'en')).toBe('Thursday, Dec 3');
    expect(lunchDayName('2026-12-03', 'es')).toBe('Jueves, 3 dic');
    expect(lunchDayName('2026-11-30', 'fr')).toBe('Lundi 30 nov.');
  });
});
