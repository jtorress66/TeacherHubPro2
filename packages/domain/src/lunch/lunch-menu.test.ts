import { describe, expect, it } from 'vitest';
import type { SchoolId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import { valueOf } from '../test-support.ts';
import {
  copyLunchWeek,
  createLunchDay,
  createLunchMenuPdf,
  lunchPdfKey,
  maxAllergyNotesLength,
  maxLunchMenuLength,
  maxLunchPdfBytes,
  mondayOf,
  schoolWeek,
  type LunchDay,
} from './lunch-menu.ts';

const schoolId = 'school-1' as SchoolId;
const date = (value: string) => value as LocalDate;
const day = (on: string, menu: string, allergyNotes: string | null = null): LunchDay => {
  const made = valueOf(createLunchDay({ schoolId, date: on, menu, allergyNotes }));
  if (made === null) throw new Error('no lunch');
  return made;
};
const pdfBytes = new TextEncoder().encode('%PDF-1.7\n%menu');

describe('createLunchDay', () => {
  it('keeps a weekday’s trimmed menu and allergy notes', () => {
    expect(
      createLunchDay({
        schoolId,
        date: '2026-11-30',
        menu: '  Rice and beans, salad ',
        allergyNotes: ' Contains milk ',
      }),
    ).toEqual({
      ok: true,
      value: {
        schoolId,
        date: '2026-11-30',
        menu: 'Rice and beans, salad',
        allergyNotes: 'Contains milk',
      },
    });
  });

  it('is no lunch at all when the day is left blank', () => {
    expect(createLunchDay({ schoolId, date: '2026-11-30', menu: ' ', allergyNotes: '' })).toEqual({
      ok: true,
      value: null,
    });
  });

  it('refuses allergy notes without a menu, a weekend day, or text that is too long', () => {
    expect(
      createLunchDay({ schoolId, date: '2026-11-30', menu: '', allergyNotes: 'Nuts' }),
    ).toEqual({ ok: false, error: { field: 'menu', code: 'required' } });
    expect(createLunchDay({ schoolId, date: '2026-11-29', menu: 'Pizza' })).toEqual({
      ok: false,
      error: { field: 'date', code: 'not_allowed' },
    });
    expect(
      createLunchDay({ schoolId, date: '2026-11-30', menu: 'x'.repeat(maxLunchMenuLength + 1) }),
    ).toEqual({ ok: false, error: { field: 'menu', code: 'too_long' } });
    expect(
      createLunchDay({
        schoolId,
        date: '2026-11-30',
        menu: 'Pizza',
        allergyNotes: 'x'.repeat(maxAllergyNotesLength + 1),
      }),
    ).toEqual({ ok: false, error: { field: 'allergyNotes', code: 'too_long' } });
    expect(createLunchDay({ schoolId, date: 'soon', menu: 'Pizza' }).ok).toBe(false);
  });
});

describe('school weeks', () => {
  it('finds the Monday of any day’s week', () => {
    expect(mondayOf(date('2026-11-30'))).toBe('2026-11-30');
    expect(mondayOf(date('2026-12-04'))).toBe('2026-11-30');
    expect(mondayOf(date('2026-12-06'))).toBe('2026-11-30');
  });

  it('lists Monday to Friday', () => {
    expect(schoolWeek(date('2026-11-30'))).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ]);
  });

  it('copies a week’s lunches to the same weekdays of another week', () => {
    const monday = day('2026-11-23', 'Soup', 'Celery');
    const thursday = day('2026-11-26', 'Tacos');
    expect(copyLunchWeek([monday, thursday], date('2026-11-30'))).toEqual([
      { ...monday, date: '2026-11-30' },
      { ...thursday, date: '2026-12-03' },
    ]);
  });
});

describe('createLunchMenuPdf', () => {
  const uploadedAt = new Date('2026-11-30T12:00:00Z');

  it('keeps a PDF’s name and size under the school’s own key', () => {
    expect(
      createLunchMenuPdf({
        schoolId,
        fileName: ' December menu.pdf ',
        bytes: pdfBytes,
        uploadedAt,
      }),
    ).toEqual({
      ok: true,
      value: {
        schoolId,
        fileName: 'December menu.pdf',
        size: pdfBytes.length,
        uploadedAt,
        key: 'lunch-menus/school-1/menu.pdf',
      },
    });
    expect(lunchPdfKey(schoolId)).toBe('lunch-menus/school-1/menu.pdf');
  });

  it('refuses a file that is not a PDF, an empty one, or one that is too large', () => {
    const word = new Uint8Array([80, 75, 3, 4]);
    expect(createLunchMenuPdf({ schoolId, fileName: 'menu.pdf', bytes: word, uploadedAt })).toEqual(
      { ok: false, error: { field: 'file', code: 'not_allowed' } },
    );
    expect(
      createLunchMenuPdf({ schoolId, fileName: 'menu.pdf', bytes: new Uint8Array(), uploadedAt }),
    ).toEqual({ ok: false, error: { field: 'file', code: 'required' } });
    const huge = new Uint8Array(maxLunchPdfBytes + 1);
    huge.set(pdfBytes);
    expect(createLunchMenuPdf({ schoolId, fileName: 'menu.pdf', bytes: huge, uploadedAt })).toEqual(
      { ok: false, error: { field: 'file', code: 'too_large' } },
    );
  });
});
