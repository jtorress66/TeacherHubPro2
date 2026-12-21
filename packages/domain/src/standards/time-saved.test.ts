import { describe, expect, it } from 'vitest';
import type { LocalDate } from '../shared/local-date.ts';
import { savedMinutes, timeSaved, weekStartOf } from './time-saved.ts';

describe('time saved', () => {
  it('counts the AI work the teacher approved, at fixed minutes per item', () => {
    expect(savedMinutes).toEqual({
      ai_support_plan_approved: { minutes: 20, per: 'approval' },
      ai_grade_approved: { minutes: 3, per: 'approval' },
      ai_standards_approved: { minutes: 1, per: 'count' },
      prep_approved: { minutes: 30, per: 'approval' },
    });
    const saved = timeSaved([
      { action: 'ai_support_plan_approved', count: 3 },
      { action: 'ai_grade_approved', count: null },
      { action: 'ai_grade_approved', count: null },
      { action: 'ai_standards_approved', count: 12 },
      { action: 'ai_standards_approved', count: null },
      // Not AI work the teacher was spared: never counted.
      { action: 'grades_sent_to_course', count: 30 },
    ]);

    expect(saved).toEqual({
      minutes: 20 + 6 + 12,
      items: [
        { action: 'ai_support_plan_approved', units: 1, minutesEach: 20, minutes: 20 },
        { action: 'ai_grade_approved', units: 2, minutesEach: 3, minutes: 6 },
        { action: 'ai_standards_approved', units: 12, minutesEach: 1, minutes: 12 },
      ],
    });
  });

  it('does not count adapted versions as time saved', () => {
    expect(
      timeSaved([
        { action: 'ai_assignment_version_approved', count: 3 },
        { action: 'ai_game_version_approved', count: 2 },
      ]),
    ).toEqual({
      minutes: 0,
      items: [],
    });
  });

  it('is nothing when nothing was approved', () => {
    expect(timeSaved([])).toEqual({ minutes: 0, items: [] });
  });

  it('counts the week from Monday', () => {
    expect(weekStartOf('2026-12-16' as LocalDate)).toBe('2026-12-14');
    expect(weekStartOf('2026-12-14' as LocalDate)).toBe('2026-12-14');
    expect(weekStartOf('2026-12-20' as LocalDate)).toBe('2026-12-14');
  });
});
