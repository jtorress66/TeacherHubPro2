import type { CalendarEvent } from '../calendar/calendar-feed.ts';
import type { Id, SchoolId, UserId } from '../shared/ids.ts';
import { addDays, compareDates, parseLocalDate, type LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, requiredText, type ValidationError } from '../shared/validation.ts';

export type SchoolEventId = Id<'SchoolEvent'>;

export const schoolEventKinds = ['no_school', 'event'] as const;
export type SchoolEventKind = (typeof schoolEventKinds)[number];

export const maxSchoolEventTitleLength = 150;
export const maxSchoolEventNotesLength = 1000;
/** Families and the dashboard see events this many days ahead. */
export const upcomingEventDays = 90;

/** A day or days on the school calendar: a day with no school, or an event. */
export interface SchoolEvent {
  readonly id: SchoolEventId;
  readonly schoolId: SchoolId;
  readonly kind: SchoolEventKind;
  readonly title: string;
  readonly startDate: LocalDate;
  /** The last day (included); the start for a one-day event. */
  readonly endDate: LocalDate;
  readonly notes: string | null;
  readonly createdBy: UserId;
}

export interface SchoolEventInput {
  readonly id: SchoolEventId;
  readonly schoolId: SchoolId;
  readonly kind: string;
  readonly title: string;
  readonly startDate: string;
  readonly endDate?: string | null;
  readonly notes?: string | null;
  readonly createdBy: UserId;
}

const isKind = (kind: string): kind is SchoolEventKind =>
  (schoolEventKinds as readonly string[]).includes(kind);

export function createSchoolEvent(input: SchoolEventInput): Result<SchoolEvent, ValidationError> {
  if (!isKind(input.kind)) return invalid('kind', 'invalid_format');
  const title = requiredText('title', input.title, maxSchoolEventTitleLength);
  if (!title.ok) return title;
  const startDate = parseLocalDate('startDate', input.startDate);
  if (!startDate.ok) return startDate;
  const end = input.endDate?.trim() ?? '';
  const endDate = end === '' ? startDate : parseLocalDate('endDate', end);
  if (!endDate.ok) return endDate;
  if (compareDates(endDate.value, startDate.value) < 0) return invalid('endDate', 'invalid_order');
  const notes = optionalText('notes', input.notes, maxSchoolEventNotesLength);
  if (!notes.ok) return notes;
  return ok({
    id: input.id,
    schoolId: input.schoolId,
    kind: input.kind,
    title: title.value,
    startDate: startDate.value,
    endDate: endDate.value,
    notes: notes.value,
    createdBy: input.createdBy,
  });
}

/** Events that touch any day from `from` to `to` (both included), earliest first. */
export const schoolEventsBetween = (
  events: readonly SchoolEvent[],
  from: LocalDate,
  to: LocalDate,
): SchoolEvent[] =>
  events
    .filter((event) => event.endDate >= from && event.startDate <= to)
    .sort(
      (a, b) =>
        compareDates(a.startDate, b.startDate) ||
        a.title.localeCompare(b.title) ||
        a.id.localeCompare(b.id),
    );

/** The words a calendar entry uses, in the reader's language. */
export interface SchoolEventLabels {
  readonly noSchool: (title: string) => string;
}

/** The event as an all-day calendar entry; "no school" days say so in their name. */
export const schoolCalendarEvent = (
  event: SchoolEvent,
  labels: SchoolEventLabels,
): CalendarEvent => ({
  uid: `school-event-${event.id}@teacherhubpro.com`,
  date: event.startDate,
  endDate: addDays(event.endDate, 1),
  summary: event.kind === 'no_school' ? labels.noSchool(event.title) : event.title,
  description: event.notes,
});
