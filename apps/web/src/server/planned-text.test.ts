import { describe, expect, it } from 'vitest';
import type { LocalDate } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { plannedText } from './planned-text.ts';

describe('where a class planned a standard', () => {
  const t = createTranslator('en');
  const text = (plannedWeeks: string[], presentations: number, courses = 0) =>
    plannedText(
      t,
      { plannedWeeks: plannedWeeks as LocalDate[], presentations, courses },
      (date) => date,
    );

  it('names the plans’ weeks, then counts the presentations and courses', () => {
    expect(text(['2026-11-02', '2026-11-09'], 0)).toBe('2026-11-02, 2026-11-09');
    expect(text(['2026-11-02'], 2)).toBe('2026-11-02, Presentations: 2');
    expect(text([], 1)).toBe('Presentations: 1');
    expect(text(['2026-11-02'], 1, 2)).toBe('2026-11-02, Presentations: 1, Courses: 2');
    expect(text([], 0, 1)).toBe('Courses: 1');
  });

  it('is empty when it is not planned', () => {
    expect(text([], 0)).toBe('');
  });
});
