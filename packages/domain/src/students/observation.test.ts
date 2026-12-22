import { describe, expect, it } from 'vitest';
import type { ObservationId, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import { errorOf, valueOf } from '../test-support.ts';
import { materialSupportAreas } from './material-supports.ts';
import {
  areasSeen,
  createObservation,
  maxObservationDetail,
  sightingArea,
  sightings,
  sightingsByArea,
  type ObservationInput,
} from './observation.ts';

const today = '2026-12-22' as LocalDate;
const facts = {
  id: 'obs-1' as ObservationId,
  schoolId: 'school-1' as SchoolId,
  studentId: 'student-1' as StudentId,
  authorId: 'teacher-1' as UserId,
  writtenAt: new Date('2026-12-22T15:00:00Z'),
};
const input = (changes: Partial<ObservationInput> = {}): ObservationInput => ({
  seenOn: today,
  sightings: ['loses_place'],
  ...changes,
});
const make = (changes: Partial<ObservationInput> = {}) =>
  createObservation(facts, input(changes), today);

describe('what a teacher can log', () => {
  it('is a fixed list in the six areas of the supports, each with several things to tap', () => {
    const groups = sightingsByArea();
    expect(groups.map((group) => group.area)).toEqual([...materialSupportAreas]);
    expect(groups.flatMap((group) => group.sightings)).toEqual([...sightings]);
    for (const group of groups) expect(group.sightings.length).toBeGreaterThanOrEqual(5);
    expect(sightingArea.loses_place).toBe('reading');
  });

  it('needs a day and one thing seen; the rest is optional', () => {
    expect(valueOf(make())).toEqual({
      ...facts,
      seenOn: today,
      sightings: ['loses_place'],
      setting: null,
      detail: null,
      tried: null,
      helped: null,
    });
    expect(errorOf(make({ sightings: [] }))).toEqual({ field: 'sightings', code: 'required' });
    expect(errorOf(make({ sightings: ['is_lazy'] }))).toEqual({
      field: 'sightings',
      code: 'not_allowed',
    });
  });

  it('keeps each thing seen once, in the list’s order, and knows their areas', () => {
    const observation = valueOf(
      make({ sightings: ['forgets_steps', 'loses_place', 'forgets_steps', 'reads_slowly'] }),
    );
    expect(observation.sightings).toEqual(['loses_place', 'reads_slowly', 'forgets_steps']);
    expect(areasSeen(observation)).toEqual(['reading', 'memory']);
  });

  it('is about a day already past, within the last year', () => {
    expect(errorOf(make({ seenOn: '2026-12-23' }))).toEqual({
      field: 'seenOn',
      code: 'not_allowed',
    });
    expect(errorOf(make({ seenOn: '2025-12-21' }))).toEqual({
      field: 'seenOn',
      code: 'not_allowed',
    });
    expect(errorOf(make({ seenOn: 'yesterday' }))).toEqual({
      field: 'seenOn',
      code: 'invalid_format',
    });
    expect(valueOf(make({ seenOn: '2026-01-05' })).seenOn).toBe('2026-01-05');
  });

  it('keeps where it happened, what was tried and whether it helped', () => {
    const observation = valueOf(
      make({
        setting: 'small_group',
        detail: '  Skipped two lines. ',
        tried: 'reading_ruler',
        helped: 'some',
      }),
    );
    expect(observation).toMatchObject({
      setting: 'small_group',
      detail: 'Skipped two lines.',
      tried: 'reading_ruler',
      helped: 'some',
    });
    for (const [field, value] of [
      ['setting', 'moon'],
      ['tried', 'magic'],
      ['helped', 'maybe'],
    ] as const) {
      expect(errorOf(make({ tried: 'breaks', [field]: value }))).toEqual({
        field,
        code: 'not_allowed',
      });
    }
  });

  it('cannot say something helped without saying what', () => {
    expect(errorOf(make({ helped: 'yes' }))).toEqual({ field: 'tried', code: 'required' });
  });

  it('describes what was seen: a condition’s name is refused, in any of the seven languages', () => {
    for (const detail of ['I think it is dyslexia', 'Parece TDAH', '可能是阅读障碍']) {
      expect(errorOf(make({ detail }))).toEqual({ field: 'detail', code: 'names_a_condition' });
    }
    expect(errorOf(make({ detail: 'x'.repeat(maxObservationDetail + 1) }))).toEqual({
      field: 'detail',
      code: 'too_long',
    });
  });
});
