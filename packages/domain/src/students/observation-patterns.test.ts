import { describe, expect, it } from 'vitest';
import type { ObservationId, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import { addDays, type LocalDate } from '../shared/local-date.ts';
import type { Observation } from './observation.ts';
import { observationPatterns, triedResults } from './observation-patterns.ts';

const today = '2026-12-22' as LocalDate;
const daysAgo = (days: number) => addDays(today, -days);

const seen = (days: number, changes: Partial<Observation> = {}): Observation => ({
  id: `obs-${String(days)}-${JSON.stringify(changes)}` as ObservationId,
  schoolId: 'school-1' as SchoolId,
  studentId: 'student-1' as StudentId,
  authorId: 'teacher-1' as UserId,
  writtenAt: new Date('2026-12-22T15:00:00Z'),
  seenOn: daysAgo(days),
  sightings: ['loses_place'],
  setting: null,
  detail: null,
  tried: null,
  helped: null,
  ...changes,
});
const patternOf = (
  observations: readonly Observation[],
  supports: Parameters<typeof observationPatterns>[1] = [],
) => observationPatterns(observations, supports, today);
const suggestion = (observations: readonly Observation[]) =>
  patternOf(observations)[0]?.suggestion ?? null;

describe('patterns in what a teacher logged', () => {
  it('are one per area seen, most often seen first, counting days and not entries', () => {
    const patterns = patternOf([
      seen(0),
      seen(0, { sightings: ['reads_slowly'] }),
      seen(3),
      seen(1, { sightings: ['forgets_steps', 'reads_slowly'] }),
    ]);
    expect(patterns.map((p) => [p.area, p.days])).toEqual([
      ['reading', 3],
      ['memory', 1],
    ]);
    expect(patterns[0]).toMatchObject({ firstSeen: daysAgo(3), lastSeen: today });
    expect(patternOf([])).toEqual([]);
  });

  it('show the last 12 weeks, oldest first, this week last', () => {
    const [pattern] = patternOf([seen(0), seen(6), seen(7), seen(83), seen(84)]);
    expect(pattern?.weeks).toHaveLength(12);
    expect(pattern?.weeks.map((week) => week.days)).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2]);
    expect(pattern?.weeks.at(-1)?.from).toBe(daysAgo(6));
  });
});

describe('suggesting supports to try', () => {
  it('needs 3 different days', () => {
    expect(suggestion([seen(0), seen(14)])).toBeNull();
    expect(suggestion([seen(0), seen(14), seen(14, { sightings: ['reads_slowly'] })])).toBeNull();
    expect(suggestion([seen(0), seen(7), seen(14)])).toBe('try_supports');
  });

  it('needs them to span at least 2 weeks', () => {
    expect(suggestion([seen(0), seen(6), seen(13)])).toBeNull();
    expect(suggestion([seen(0), seen(6), seen(14)])).toBe('try_supports');
  });

  it('looks only at the last 6 months, so an old worry does not come back', () => {
    expect(suggestion([seen(0), seen(170), seen(182)])).toBe('try_supports');
    expect(suggestion([seen(0), seen(170), seen(183)])).toBeNull();
  });

  it('offers the area’s supports the student does not have yet', () => {
    const [pattern] = patternOf([seen(0), seen(7), seen(14)], ['read_aloud', 'calculator']);
    expect(pattern?.toTry).toContain('reading_ruler');
    expect(pattern?.toTry).not.toContain('read_aloud');
    expect(pattern?.toTry).not.toContain('calculator');
  });
});

describe('suggesting a talk with the specialist', () => {
  const ruler = (helped: 'yes' | 'some' | 'no') => ({ tried: 'reading_ruler' as const, helped });
  const six = (changes: Partial<Observation> = {}) => [
    seen(0, changes),
    ...[8, 16, 24, 32, 42].map((days) => seen(days)),
  ];

  it('needs 6 days across at least 6 weeks, and something tried that did not fully help', () => {
    expect(suggestion(six(ruler('no')))).toBe('talk_to_specialist');
    expect(suggestion(six(ruler('some')))).toBe('talk_to_specialist');
    expect(suggestion(six(ruler('no')).slice(0, 5).concat(seen(41)))).toBe('try_supports');
    expect(suggestion([seen(0, ruler('no')), seen(8), seen(16), seen(24), seen(42)])).toBe(
      'try_supports',
    );
  });

  it('is not made when nothing was tried, or what was tried helped', () => {
    expect(suggestion(six())).toBe('try_supports');
    expect(suggestion(six(ruler('yes')))).toBe('try_supports');
    expect(suggestion(six({ tried: 'reading_ruler', helped: null }))).toBe('try_supports');
  });

  it('counts what was tried in that area only', () => {
    const other = seen(1, { sightings: ['forgets_steps'], ...ruler('no') });
    expect(patternOf([...six(), other]).find((p) => p.area === 'reading')?.suggestion).toBe(
      'try_supports',
    );
  });
});

describe('what helped and what did not', () => {
  it('counts each thing tried, most often first, and leaves out what has no answer yet', () => {
    const results = triedResults([
      seen(0, { tried: 'breaks', helped: 'yes' }),
      seen(1, { tried: 'read_aloud', helped: 'some' }),
      seen(2, { tried: 'read_aloud', helped: 'yes' }),
      seen(3, { tried: 'read_aloud', helped: 'no' }),
      seen(4, { tried: 'seating', helped: null }),
      seen(5),
    ]);
    expect(results.helped).toEqual([
      { support: 'read_aloud', times: 2 },
      { support: 'breaks', times: 1 },
    ]);
    expect(results.didNot).toEqual([{ support: 'read_aloud', times: 1 }]);
  });
});
