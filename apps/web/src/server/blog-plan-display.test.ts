import { describe, expect, it } from 'vitest';
import { aiCostLabel, hourLabel, publishSlotLabel } from './blog-plan-display.ts';

describe('the content plan on screen', () => {
  it('shows a publishing time in Puerto Rico time, in the page’s language', () => {
    const slot = new Date('2026-12-08T11:00:00Z');
    expect(publishSlotLabel(slot, 'en')).toBe('Tuesday, December 8 at 7:00 AM');
    expect(publishSlotLabel(slot, 'es')).toMatch(/^martes, 8 de diciembre/u);
  });

  it('names the hours of the day in the page’s language', () => {
    expect(hourLabel(7, 'en')).toBe('7:00 AM');
    expect(hourLabel(19, 'es')).toMatch(/^19:00/u);
  });

  it('shows an AI cost in dollars', () => {
    expect(aiCostLabel(280_000, 'en')).toBe('$0.28');
  });
});
