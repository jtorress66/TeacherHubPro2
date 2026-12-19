import { describe, expect, it } from 'vitest';
import { createTranslator } from '@thp/i18n';
import { pilotChange, pilotErrorKey, pilotValue } from './pilot-view.ts';

const en = createTranslator('en');

describe('pilot values', () => {
  it("shows each goal's value in its unit, and a dash when there are too few results", () => {
    expect(pilotValue('mastery', 72, 'en', en)).toBe('72%');
    expect(pilotValue('support', 3, 'en', en)).toBe('3');
    expect(pilotValue('time_saved', 4.5, 'en', en)).toBe('4.5 h');
    expect(pilotValue('time_saved', 4.5, 'es', createTranslator('es'))).toBe('4,5 h');
    expect(pilotValue('attendance', null, 'en', en)).toBe('—');
  });

  it('signs the change, in points for a share', () => {
    expect(pilotChange('mastery', 22, 'en', en)).toBe('+22 pts');
    expect(pilotChange('attendance', -2, 'en', en)).toBe('-2 pts');
    expect(pilotChange('support', 0, 'en', en)).toBe('0');
    expect(pilotChange('time_saved', 3.3, 'en', en)).toBe('+3.3 h');
    expect(pilotChange('completion', null, 'en', en)).toBe('—');
  });
});

describe('pilot form messages', () => {
  it('says the pilot rules in their own words', () => {
    expect(pilotErrorKey({ field: 'pilot', code: 'not_allowed' })).toBe('skills.pilotErrorRunning');
    expect(pilotErrorKey({ field: 'startDate', code: 'not_allowed' })).toBe(
      'skills.pilotErrorStart',
    );
    expect(pilotErrorKey({ field: 'endDate', code: 'too_short' })).toBe('skills.pilotErrorLength');
    expect(pilotErrorKey({ field: 'endDate', code: 'too_long' })).toBe('skills.pilotErrorLength');
    expect(pilotErrorKey({ field: 'endDate', code: 'invalid_order' })).toBeNull();
    expect(pilotErrorKey({ code: 'forbidden' })).toBeNull();
  });
});
