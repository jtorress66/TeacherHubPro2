import { describe, expect, it } from 'vitest';
import {
  aroundSlot,
  dueAtOf,
  familyHomeworkLabel,
  homeworkProblem,
  slot,
  studentHomeworkLabel,
} from './homework-view.ts';

const form = (entries: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(entries)) data.append(name, value);
  return data;
};

describe('dueAtOf', () => {
  it('reads the due date and time in the teacher’s time zone', () => {
    expect(
      dueAtOf(form({ dueDate: '2026-12-18', dueTime: '08:30' }), 'America/Puerto_Rico'),
    ).toEqual({ ok: true, value: new Date('2026-12-18T12:30:00Z') });
  });

  it('is due at the end of the day when no time is given', () => {
    expect(dueAtOf(form({ dueDate: '2026-12-18', dueTime: '' }), 'UTC')).toEqual({
      ok: true,
      value: new Date('2026-12-18T23:59:00Z'),
    });
  });

  it('asks for a date when there is none or it is not a date', () => {
    const missing = { ok: false, error: { field: 'dueAt', code: 'required' } };
    expect(dueAtOf(form({}), 'UTC')).toEqual(missing);
    expect(dueAtOf(form({ dueDate: 'soon' }), 'UTC')).toEqual(missing);
    expect(dueAtOf(form({ dueDate: '2026-12-18', dueTime: '25:99' }), 'UTC')).toEqual(missing);
  });
});

describe('aroundSlot', () => {
  it('splits a sentence around the place where the date goes', () => {
    expect(aroundSlot(`Late · was due ${slot}`)).toEqual(['Late · was due ', '']);
    expect(aroundSlot(`À rendre le ${slot} !`)).toEqual(['À rendre le ', ' !']);
  });

  it('keeps a sentence with no date whole', () => {
    expect(aroundSlot('Done ✓')).toEqual(['Done ✓', null]);
  });
});

describe('homeworkProblem', () => {
  it('names why homework could not be set', () => {
    expect(homeworkProblem({ field: 'dueAt', code: 'required' })).toBe('dueRequired');
    expect(homeworkProblem({ field: 'dueAt', code: 'out_of_range' })).toBe('dueRange');
    expect(homeworkProblem({ field: 'classId', code: 'required' })).toBe('needsClass');
    expect(homeworkProblem({ code: 'forbidden' })).toBe('failed');
  });
});

describe('studentHomeworkLabel', () => {
  it('shows the due date until the student plays', () => {
    expect(studentHomeworkLabel({ state: 'open', status: 'not_started' })).toBe('due');
  });

  it('shows done once played, and done late when first played after the due date', () => {
    expect(studentHomeworkLabel({ state: 'open', status: 'done' })).toBe('done');
    expect(studentHomeworkLabel({ state: 'late', status: 'done' })).toBe('done');
    expect(studentHomeworkLabel({ state: 'late', status: 'late' })).toBe('doneLate');
  });

  it('shows late when the due date passed without a play', () => {
    expect(studentHomeworkLabel({ state: 'late', status: 'not_started' })).toBe('late');
  });
});

describe('familyHomeworkLabel', () => {
  it('says done, done late, not yet, or past due, never a score', () => {
    expect(familyHomeworkLabel({ state: 'open', status: 'done' })).toBe('done');
    expect(familyHomeworkLabel({ state: 'late', status: 'late' })).toBe('doneLate');
    expect(familyHomeworkLabel({ state: 'open', status: 'not_started' })).toBe('notYet');
    expect(familyHomeworkLabel({ state: 'late', status: 'not_started' })).toBe('late');
  });
});
