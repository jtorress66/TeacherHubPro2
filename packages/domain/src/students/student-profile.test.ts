import { describe, expect, it } from 'vitest';
import type { SchoolId, StudentId } from '../shared/ids.ts';
import { emptyStudentProfile, setStudentProfile } from './student-profile.ts';

const facts = { id: 's-1' as StudentId, schoolId: 'school-a' as SchoolId };
const now = new Date('2026-12-17T15:00:00Z');

describe('a student’s supports and interests', () => {
  it('keeps the chosen supports in the list’s order, once each', () => {
    expect(
      setStudentProfile(
        facts,
        { supports: ['visuals', 'extra_time', 'visuals'], interests: [] },
        now,
      ),
    ).toEqual({
      ok: true,
      value: { ...facts, supports: ['extra_time', 'visuals'], interests: [], updatedAt: now },
    });
  });

  it('refuses a support that is not on the list', () => {
    expect(setStudentProfile(facts, { supports: ['mind_reading'], interests: [] }, now)).toEqual({
      ok: false,
      error: { field: 'supports', code: 'invalid_format' },
    });
  });

  it('trims interests, drops blanks and repeats, and keeps up to five short ones', () => {
    const set = setStudentProfile(
      facts,
      { supports: [], interests: [' Baseball ', '', 'baseball', 'Drawing'] },
      now,
    );
    expect(set.ok && set.value.interests).toEqual(['Baseball', 'Drawing']);
    expect(
      setStudentProfile(facts, { supports: [], interests: ['a', 'b', 'c', 'd', 'e', 'f'] }, now),
    ).toEqual({ ok: false, error: { field: 'interests', code: 'too_large' } });
    expect(setStudentProfile(facts, { supports: [], interests: ['x'.repeat(31)] }, now)).toEqual({
      ok: false,
      error: { field: 'interests', code: 'too_long' },
    });
  });

  it('starts empty', () => {
    expect(emptyStudentProfile(facts)).toEqual({
      ...facts,
      supports: [],
      interests: [],
      updatedAt: null,
    });
  });
});
