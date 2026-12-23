import { describe, expect, it } from 'vitest';
import type { SchoolId, StudentId } from '../shared/ids.ts';
import {
  emptyStudentProfile,
  familySupports,
  setStudentProfile,
  shareSupports,
} from './student-profile.ts';

const facts = { id: 's-1' as StudentId, schoolId: 'school-a' as SchoolId };
const now = new Date('2026-12-17T15:00:00Z');

describe('a student’s supports and interests', () => {
  it('keeps the chosen supports in the list’s order, once each', () => {
    expect(
      setStudentProfile(
        facts,
        { supports: ['visuals', 'extra_time', 'visuals'], interests: [], shared: [] },
        now,
      ),
    ).toEqual({
      ok: true,
      value: {
        ...facts,
        supports: ['extra_time', 'visuals'],
        interests: [],
        shared: [],
        updatedAt: now,
      },
    });
  });

  it('refuses a support that is not on the list', () => {
    expect(
      setStudentProfile(facts, { supports: ['mind_reading'], interests: [], shared: [] }, now),
    ).toEqual({
      ok: false,
      error: { field: 'supports', code: 'invalid_format' },
    });
  });

  it('trims interests, drops blanks and repeats, and keeps up to five short ones', () => {
    const set = setStudentProfile(
      facts,
      { supports: [], interests: [' Baseball ', '', 'baseball', 'Drawing'], shared: [] },
      now,
    );
    expect(set.ok && set.value.interests).toEqual(['Baseball', 'Drawing']);
    expect(
      setStudentProfile(
        facts,
        { supports: [], interests: ['a', 'b', 'c', 'd', 'e', 'f'], shared: [] },
        now,
      ),
    ).toEqual({ ok: false, error: { field: 'interests', code: 'too_large' } });
    expect(
      setStudentProfile(facts, { supports: [], interests: ['x'.repeat(31)], shared: [] }, now),
    ).toEqual({
      ok: false,
      error: { field: 'interests', code: 'too_long' },
    });
  });

  it('starts empty', () => {
    expect(emptyStudentProfile(facts)).toEqual({
      ...facts,
      supports: [],
      interests: [],
      shared: [],
      updatedAt: null,
    });
  });
});

describe('the supports a family may see', () => {
  const profile = (supports: readonly string[], shared: readonly string[] = []) => {
    const set = setStudentProfile(facts, { supports, interests: [], shared }, now);
    if (!set.ok) throw new Error('refused');
    return set.value;
  };
  const shared = (from: ReturnType<typeof profile>, chosen: readonly string[]) => {
    const result = shareSupports(from, chosen);
    if (!result.ok) throw new Error('refused');
    return result.value;
  };

  it('are none until the teacher chooses, then only those', () => {
    const before = profile(['read_aloud', 'extra_time', 'visuals']);
    expect(familySupports(before)).toEqual([]);
    const after = shared(before, ['visuals', 'read_aloud', 'visuals']);
    expect(familySupports(after)).toEqual(['read_aloud', 'visuals']);
    expect(after.supports).toEqual(before.supports);
    expect(familySupports(shared(after, []))).toEqual([]);
  });

  it('cannot include one the student does not have', () => {
    const refused = { ok: false, error: { field: 'shared', code: 'not_allowed' } };
    expect(shareSupports(profile(['visuals']), ['read_aloud'])).toEqual(refused);
    expect(shareSupports(profile(['visuals']), ['magic'])).toEqual(refused);
  });

  it('leave out a new support, and forget one that was turned off, until chosen again', () => {
    const sharing = shared(profile(['read_aloud', 'visuals']), ['read_aloud', 'visuals']);
    const added = profile(['read_aloud', 'visuals', 'extra_time'], sharing.shared);
    expect(familySupports(added)).toEqual(['read_aloud', 'visuals']);
    const removed = profile(['visuals'], added.shared);
    expect(familySupports(removed)).toEqual(['visuals']);
    expect(familySupports(profile(['read_aloud', 'visuals'], removed.shared))).toEqual(['visuals']);
  });
});
