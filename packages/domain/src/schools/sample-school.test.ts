import { describe, expect, it } from 'vitest';
import type { SchoolId } from '../shared/ids.ts';
import { rateRules } from '../security/rate-rules.ts';
import {
  isSampleOver,
  isUndeliverableEmail,
  prepWeekAiTries,
  sampleAiTries,
  sampleAiTriesLeft,
  sampleHoursLeft,
  sampleSchoolHours,
  sampleTeacherEmail,
  startSampleSchool,
} from './sample-school.ts';

const schoolId = 'school-1' as SchoolId;
const now = new Date('2026-11-29T15:00:00Z');

describe('startSampleSchool', () => {
  it('lasts 24 hours and has used no AI tries yet', () => {
    expect(sampleSchoolHours).toBe(24);
    expect(startSampleSchool({ schoolId, now })).toEqual({
      schoolId,
      startedAt: now,
      endsAt: new Date('2026-11-30T15:00:00Z'),
      aiTriesUsed: 0,
    });
  });

  it('is over from the moment it ends', () => {
    const sample = startSampleSchool({ schoolId, now });

    expect(isSampleOver(sample, new Date(sample.endsAt.getTime() - 1))).toBe(false);
    expect(isSampleOver(sample, sample.endsAt)).toBe(true);
  });
});

describe('AI tries', () => {
  it('gives a sample school five, and a prep week costs three of them', () => {
    expect(sampleAiTries).toBe(5);
    expect(prepWeekAiTries).toBe(3);
  });

  it('counts down the tries left and never below zero', () => {
    const sample = startSampleSchool({ schoolId, now });

    expect(sampleAiTriesLeft(sample)).toBe(5);
    expect(sampleAiTriesLeft({ ...sample, aiTriesUsed: 3 })).toBe(2);
    expect(sampleAiTriesLeft({ ...sample, aiTriesUsed: 7 })).toBe(0);
  });
});

describe('the sample teacher’s address', () => {
  it('is on a reserved domain that can never receive mail', () => {
    const email = sampleTeacherEmail('A1b2-C3');

    expect(email).toBe('teacher-a1b2-c3@sample.invalid');
    expect(isUndeliverableEmail(email)).toBe(true);
  });

  it('treats only .invalid addresses as undeliverable', () => {
    expect(isUndeliverableEmail('ana@school.edu')).toBe(false);
    expect(isUndeliverableEmail('ana@invalid.school.edu')).toBe(false);
    expect(isUndeliverableEmail('ana@x.INVALID')).toBe(true);
  });
});

describe('sample school limits', () => {
  it('allows 40 sample schools a day across the site and 3 a day from one address', () => {
    const day = 24 * 60 * 60 * 1000;

    expect(rateRules.sampleSchool).toEqual({ limit: 40, windowMs: day });
    expect(rateRules.sampleSchoolAddress).toEqual({ limit: 3, windowMs: day });
  });
});

describe('sampleHoursLeft', () => {
  it('rounds up to whole hours and is zero once the sample school ends', () => {
    const sample = startSampleSchool({ schoolId, now });
    const at = (ms: number) => new Date(now.getTime() + ms);
    const hour = 60 * 60 * 1000;

    expect(sampleHoursLeft(sample, now)).toBe(24);
    expect(sampleHoursLeft(sample, at(hour + 1))).toBe(23);
    expect(sampleHoursLeft(sample, at(23 * hour + 1))).toBe(1);
    expect(sampleHoursLeft(sample, at(24 * hour))).toBe(0);
    expect(sampleHoursLeft(sample, at(30 * hour))).toBe(0);
  });
});
