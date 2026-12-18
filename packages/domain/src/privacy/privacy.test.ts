import { describe, expect, it } from 'vitest';
import { declinedRetentionDays, enrolledRetentionDays } from '../admissions/admissions.ts';
import { linkLifetimeDays } from '../assignments/student-link.ts';
import { studyHelperLimits } from '../learning/study-helper.ts';
import { deletionHoldDays } from '../schools/school-deletion.ts';
import { recordViewDay, retentionRules } from './privacy.ts';

describe('recordViewDay', () => {
  it('counts a view by the day it happened in UTC, so a person is logged once a day', () => {
    expect(recordViewDay(new Date('2026-12-18T23:59:00Z'))).toBe('2026-12-18');
    expect(recordViewDay(new Date('2026-12-19T00:01:00Z'))).toBe('2026-12-19');
  });
});

describe('retentionRules', () => {
  it('takes every period from the rule the app enforces, never a typed number', () => {
    const days = Object.fromEntries(retentionRules.map((rule) => [rule.id, rule.days]));
    expect(days).toEqual({
      study_helper_chats: studyHelperLimits.retentionDays,
      declined_applications: declinedRetentionDays,
      enrolled_applications: enrolledRetentionDays,
      student_links: linkLifetimeDays,
      deleted_school: deletionHoldDays,
    });
  });

  it('says whether data is deleted or a link simply stops working', () => {
    expect(retentionRules.find((r) => r.id === 'student_links')?.ends).toBe('expires');
    expect(retentionRules.find((r) => r.id === 'deleted_school')?.ends).toBe('deleted');
  });
});
