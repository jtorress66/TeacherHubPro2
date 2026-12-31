import { describe, expect, it } from 'vitest';
import type { LocalDate } from '../shared/local-date.ts';
import { demoRequest } from './demo-request.ts';

const today = '2026-12-30' as LocalDate;
const request = {
  organization: 'Riverside Elementary',
  day: '2027-01-12',
  time: 'morning',
  teachers: '25',
  place: 'San Juan, Puerto Rico',
  notes: 'The school dashboard.',
  today,
};

describe('demoRequest', () => {
  it('writes the wanted day, time, place and size for the team to answer', () => {
    expect(demoRequest(request)).toEqual({
      ok: true,
      value: [
        'Demonstration requested',
        'Day: 2027-01-12 (Tue)',
        'Time: morning',
        'Place: San Juan, Puerto Rico',
        'Teachers: 25',
        '',
        'The school dashboard.',
      ].join('\n'),
    });
  });

  it('leaves out what was not filled in', () => {
    const result = demoRequest({ ...request, teachers: '', notes: ' ' });
    expect(result.ok && result.value).not.toMatch(/Teachers|\n\n/u);
  });

  it('needs the school, the place and a day that has not passed', () => {
    const field = (change: Partial<typeof request>) => {
      const result = demoRequest({ ...request, ...change });
      return result.ok ? null : result.error.field;
    };
    expect(field({ organization: '' })).toBe('organization');
    expect(field({ place: '' })).toBe('place');
    expect(field({ day: '' })).toBe('day');
    expect(field({ day: '2026-12-29' })).toBe('day');
    expect(field({ time: 'midnight' })).toBe('time');
    expect(field({ teachers: 'many' })).toBe('teachers');
  });
});
