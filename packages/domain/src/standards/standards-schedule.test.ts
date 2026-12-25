import { describe, expect, it } from 'vitest';
import type { LocalDate } from '../shared/local-date.ts';
import { createScheduleMonths, scheduleStatus, schoolYearMonths } from './standards-schedule.ts';

const day = (text: string) => text as LocalDate;

describe('the months of a school year', () => {
  it('starts with the month the school chose', () => {
    expect(schoolYearMonths(8)).toEqual([8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7]);
    expect(schoolYearMonths(1)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
});

describe('where a standard is in the schedule', () => {
  const status = (month: number | null, today: string, taughtOn: string | null = null) =>
    scheduleStatus({
      month,
      firstMonth: 8,
      today: day(today),
      taughtOn: taughtOn === null ? null : day(taughtOn),
    });

  it('is not scheduled without a month', () => {
    expect(status(null, '2026-12-25')).toBe('not_scheduled');
  });

  it('is on time until its month ends, and behind the day after', () => {
    expect(status(10, '2026-10-31')).toBe('on_time');
    expect(status(10, '2026-11-01')).toBe('behind');
    expect(status(12, '2026-12-31')).toBe('on_time');
    expect(status(12, '2027-01-01')).toBe('behind');
  });

  it('counts January to July in the year after the school year starts', () => {
    expect(status(2, '2026-12-25')).toBe('on_time');
    expect(status(2, '2027-03-01')).toBe('behind');
    expect(status(10, '2027-03-01')).toBe('behind');
    // A new school year starts over.
    expect(status(10, '2027-08-01')).toBe('on_time');
  });

  it('is on time when taught by the end of its month, and caught up when taught later', () => {
    expect(status(10, '2026-12-25', '2026-10-31')).toBe('on_time');
    expect(status(10, '2026-12-25', '2026-09-01')).toBe('on_time');
    expect(status(10, '2026-12-25', '2026-11-01')).toBe('caught_up');
  });
});

describe('the months a school chose', () => {
  const codes = ['A.1', 'A.2', 'A.3'];

  it('keeps each standard’s month and leaves out those without one', () => {
    expect(
      createScheduleMonths(
        { firstMonth: '8', months: { 'A.1': '9', 'A.2': '', 'MADE.UP': '10' } },
        codes,
      ),
    ).toEqual({ ok: true, value: { firstMonth: 8, months: { 'A.1': 9 } } });
  });

  it('asks when the school year starts instead of guessing it', () => {
    expect(createScheduleMonths({ firstMonth: '', months: { 'A.1': '9' } }, codes)).toEqual({
      ok: false,
      error: { field: 'firstMonth', code: 'required' },
    });
  });

  it.each(['0', '13', '1.5', 'May'])('refuses %s as a month', (month) => {
    expect(createScheduleMonths({ firstMonth: month, months: {} }, codes)).toMatchObject({
      error: { field: 'firstMonth', code: 'not_allowed' },
    });
    expect(
      createScheduleMonths({ firstMonth: '8', months: { 'A.1': month } }, codes),
    ).toMatchObject({ error: { field: 'months', code: 'not_allowed' } });
  });
});
