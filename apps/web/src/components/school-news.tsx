import type { Announcement, LocalDate, SchoolEvent } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

const dayOf = (locale: Locale) =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });

/** A calendar day (no time zone of its own) in the reader's language. */
export const formatDay = (date: LocalDate, locale: Locale): string =>
  dayOf(locale).format(new Date(`${date}T12:00:00Z`));

/** An event's day, or its first to last day. */
export function eventDates(event: SchoolEvent, locale: Locale): string {
  if (event.startDate === event.endDate) return formatDay(event.startDate, locale);
  return createTranslator(locale)('schoolNews.dateRange', {
    start: formatDay(event.startDate, locale),
    end: formatDay(event.endDate, locale),
  });
}

/** When a post went up, as a date in the reader's language. */
export const postedOn = (post: { readonly postedAt: Date }, locale: Locale): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(post.postedAt);

/** Posts as families read them: title, date and the message with its line breaks. */
export function AnnouncementItems({
  announcements,
  locale,
}: {
  readonly announcements: readonly Announcement[];
  readonly locale: Locale;
}) {
  return (
    <ul className="list announcements">
      {announcements.map((post) => (
        <li key={post.id} data-testid="announcement">
          <h3>{post.title}</h3>
          <p className="hint">{postedOn(post, locale)}</p>
          <p className="announcement-body">{post.body}</p>
        </li>
      ))}
    </ul>
  );
}

/** Calendar days: dates, the kind ("No school" or "Event"), the name and any notes. */
export function SchoolEventItems({
  events,
  locale,
  label,
}: {
  readonly events: readonly SchoolEvent[];
  readonly locale: Locale;
  readonly label: string;
}) {
  const t = createTranslator(locale);
  return (
    <ul className="list" aria-label={label}>
      {events.map((event) => (
        <li key={event.id} data-testid="school-event">
          <strong>{eventDates(event, locale)}</strong>{' '}
          <span className={`badge ${event.kind === 'no_school' ? 'priority-high' : ''}`}>
            {t(`schoolNews.kind_${event.kind}`)}
          </span>{' '}
          {event.title}
          {event.notes === null ? null : <span className="hint"> · {event.notes}</span>}
        </li>
      ))}
    </ul>
  );
}
