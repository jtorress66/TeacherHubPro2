import { weekdayOf } from '../command-center/today.ts';
import { compareDates, parseLocalDate, type LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, requiredText, type ValidationError } from '../shared/validation.ts';

/** The parts of the day a school can ask for. */
export const demoTimes = ['morning', 'midday', 'afternoon'] as const;

/**
 * A school's request for a demonstration, as the message the team reads (in English). The day is
 * only a wish: a person writes back to confirm it.
 */
export function demoRequest(input: {
  readonly organization: string;
  readonly day: string;
  readonly time: string;
  readonly teachers: string;
  readonly place: string;
  readonly notes: string;
  /** In universal time, so "tomorrow" is never refused in a time zone behind it. */
  readonly today: LocalDate;
}): Result<string, ValidationError> {
  const organization = requiredText('organization', input.organization, 200);
  if (!organization.ok) return organization;
  const day = parseLocalDate('day', input.day);
  if (!day.ok) return day;
  if (compareDates(day.value, input.today) < 0) return invalid('day', 'not_allowed');
  if (!(demoTimes as readonly string[]).includes(input.time)) return invalid('time', 'not_allowed');
  const place = requiredText('place', input.place, 200);
  if (!place.ok) return place;
  const teachers = input.teachers.trim();
  if (!/^\d{0,6}$/u.test(teachers)) return invalid('teachers', 'not_allowed');
  const notes = optionalText('notes', input.notes, 1500);
  if (!notes.ok) return notes;
  return ok(
    [
      'Demonstration requested',
      `Day: ${day.value} (${weekdayOf(day.value)})`,
      `Time: ${input.time}`,
      `Place: ${place.value}`,
      ...(teachers === '' ? [] : [`Teachers: ${teachers}`]),
      ...(notes.value === null ? [] : ['', notes.value]),
    ].join('\n'),
  );
}
