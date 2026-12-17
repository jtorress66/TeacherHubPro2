import { describe, expect, it } from 'vitest';
import { hoursAndMinutes, signedPoints } from './follow-up-view.ts';

describe('follow-up figures', () => {
  it('splits minutes saved into hours and minutes', () => {
    expect(hoursAndMinutes(100)).toEqual({ hours: 1, minutes: 40 });
    expect(hoursAndMinutes(20)).toEqual({ hours: 0, minutes: 20 });
  });

  it('shows a change with its sign, and no sign for no change', () => {
    expect(signedPoints('en', 18)).toBe('+18');
    expect(signedPoints('en', -5)).toBe('-5');
    expect(signedPoints('en', 0)).toBe('0');
  });
});
