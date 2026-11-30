import { maxAttachmentBytes } from '../assignments/attachment.ts';
import type { SchoolId } from '../shared/ids.ts';
import { addDays, parseLocalDate, type LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, requiredText, type ValidationError } from '../shared/validation.ts';

export const maxLunchMenuLength = 500;
export const maxAllergyNotesLength = 300;
/** The monthly menu PDF can be as large as an assignment file. */
export const maxLunchPdfBytes = maxAttachmentBytes;

/** What the school serves for lunch on one school day, with notes for families with allergies. */
export interface LunchDay {
  readonly schoolId: SchoolId;
  /** A Monday to Friday. */
  readonly date: LocalDate;
  readonly menu: string;
  readonly allergyNotes: string | null;
}

export interface LunchDayInput {
  readonly schoolId: SchoolId;
  readonly date: string;
  readonly menu: string;
  readonly allergyNotes?: string | null;
}

/** 0 for Monday … 6 for Sunday. */
const weekdayIndex = (date: LocalDate): number =>
  (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

/** The Monday of the week a day falls in. */
export const mondayOf = (date: LocalDate): LocalDate => addDays(date, -weekdayIndex(date));

/** Monday to Friday of the week that starts on `monday`. */
export const schoolWeek = (monday: LocalDate): LocalDate[] =>
  [0, 1, 2, 3, 4].map((offset) => addDays(monday, offset));

/**
 * One day's lunch; null when the day is left blank (no lunch posted). Only Monday to Friday, and
 * allergy notes need a menu to go with.
 */
export function createLunchDay(input: LunchDayInput): Result<LunchDay | null, ValidationError> {
  const date = parseLocalDate('date', input.date);
  if (!date.ok) return date;
  if (weekdayIndex(date.value) > 4) return invalid('date', 'not_allowed');
  const notes = optionalText('allergyNotes', input.allergyNotes, maxAllergyNotesLength);
  if (!notes.ok) return notes;
  if (input.menu.trim() === '' && notes.value === null) return ok(null);
  const menu = requiredText('menu', input.menu, maxLunchMenuLength);
  if (!menu.ok) return menu;
  return ok({
    schoolId: input.schoolId,
    date: date.value,
    menu: menu.value,
    allergyNotes: notes.value,
  });
}

/** A week's lunches moved to the same weekdays of the week starting on `toMonday`. */
export const copyLunchWeek = (days: readonly LunchDay[], toMonday: LocalDate): LunchDay[] =>
  days.map((lunch) => ({ ...lunch, date: addDays(toMonday, weekdayIndex(lunch.date)) }));

/** Where a school's menu PDF is kept; the second part is the school, so it goes with the school. */
export const lunchPdfKey = (schoolId: SchoolId): string => `lunch-menus/${schoolId}/menu.pdf`;

/** The school's menu PDF (one at a time; a new one replaces it). Its bytes are under `key`. */
export interface LunchMenuPdf {
  readonly schoolId: SchoolId;
  readonly fileName: string;
  readonly size: number;
  readonly uploadedAt: Date;
  readonly key: string;
}

const pdfSignature = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"

/** Whether the bytes start like a PDF, whatever the file is called. */
const isPdf = (bytes: Uint8Array): boolean =>
  pdfSignature.every((byte, index) => bytes[index] === byte);

export function createLunchMenuPdf(input: {
  readonly schoolId: SchoolId;
  readonly fileName: string;
  readonly bytes: Uint8Array;
  readonly uploadedAt: Date;
}): Result<LunchMenuPdf, ValidationError> {
  if (input.bytes.length === 0) return invalid('file', 'required');
  if (input.bytes.length > maxLunchPdfBytes) return invalid('file', 'too_large');
  if (!isPdf(input.bytes)) return invalid('file', 'not_allowed');
  const fileName = requiredText('file', input.fileName);
  if (!fileName.ok) return fileName;
  return ok({
    schoolId: input.schoolId,
    fileName: fileName.value,
    size: input.bytes.length,
    uploadedAt: input.uploadedAt,
    key: lunchPdfKey(input.schoolId),
  });
}
