import { describe, expect, it } from 'vitest';
import type { SchoolId, UserId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import { valueOf } from '../test-support.ts';
import {
  createSchoolEvent,
  schoolCalendarEvent,
  schoolEventsBetween,
  type SchoolEvent,
  type SchoolEventId,
  type SchoolEventInput,
} from './school-event.ts';

const input = (overrides: Partial<SchoolEventInput> = {}): SchoolEventInput => ({
  id: 'event-1' as SchoolEventId,
  schoolId: 'school-1' as SchoolId,
  kind: 'no_school',
  title: ' Thanksgiving break ',
  startDate: '2026-11-26',
  endDate: '2026-11-27',
  notes: '  ',
  createdBy: 'admin-1' as UserId,
  ...overrides,
});

const made = (overrides: Partial<SchoolEventInput> = {}): SchoolEvent =>
  valueOf(createSchoolEvent(input(overrides)));

const date = (value: string) => value as LocalDate;

describe('createSchoolEvent', () => {
  it('keeps the kind, a trimmed title, the dates and blank notes as none', () => {
    expect(made()).toEqual({
      id: 'event-1',
      schoolId: 'school-1',
      kind: 'no_school',
      title: 'Thanksgiving break',
      startDate: '2026-11-26',
      endDate: '2026-11-27',
      notes: null,
      createdBy: 'admin-1',
    });
  });

  it('makes a one-day event when there is no end date', () => {
    expect(made({ endDate: '' }).endDate).toBe('2026-11-26');
    expect(made({ endDate: null }).endDate).toBe('2026-11-26');
  });

  it('refuses an end before the start, an unknown kind, or a missing title or date', () => {
    expect(createSchoolEvent(input({ endDate: '2026-11-25' }))).toEqual({
      ok: false,
      error: { field: 'endDate', code: 'invalid_order' },
    });
    expect(createSchoolEvent(input({ kind: 'party' }))).toEqual({
      ok: false,
      error: { field: 'kind', code: 'invalid_format' },
    });
    expect(createSchoolEvent(input({ title: '' }))).toEqual({
      ok: false,
      error: { field: 'title', code: 'required' },
    });
    expect(createSchoolEvent(input({ startDate: '' })).ok).toBe(false);
  });
});

describe('schoolEventsBetween', () => {
  it('keeps events that touch the range, in date order', () => {
    const before = made({ id: 'e1' as SchoolEventId, startDate: '2026-10-01', endDate: '' });
    const overlapping = made({
      id: 'e2' as SchoolEventId,
      startDate: '2026-11-28',
      endDate: '2026-12-02',
    });
    const inside = made({ id: 'e3' as SchoolEventId, startDate: '2026-12-10', endDate: '' });
    const after = made({ id: 'e4' as SchoolEventId, startDate: '2027-03-01', endDate: '' });

    expect(
      schoolEventsBetween(
        [inside, after, before, overlapping],
        date('2026-12-01'),
        date('2027-01-01'),
      ),
    ).toEqual([overlapping, inside]);
  });
});

describe('schoolCalendarEvent', () => {
  const labels = { noSchool: (title: string) => `No school: ${title}` };

  it('is an all-day entry that ends the day after its last day, with its notes', () => {
    expect(schoolCalendarEvent(made({ notes: 'Offices closed' }), labels)).toEqual({
      uid: 'school-event-event-1@teacherhubpro.com',
      date: '2026-11-26',
      endDate: '2026-11-28',
      summary: 'No school: Thanksgiving break',
      description: 'Offices closed',
    });
  });

  it('names an ordinary event by its title alone', () => {
    expect(
      schoolCalendarEvent(made({ kind: 'event', title: 'Science fair' }), labels).summary,
    ).toBe('Science fair');
  });
});
