import type { LocalDate } from '@thp/domain';
import type { Locale } from '@thp/i18n';

/** The first letter in upper case ("lunes" starts a line as "Lunes"). */
const capitalized = (text: string, locale: Locale): string =>
  text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

/** "Monday, Nov 30" in the reader's language (a calendar day, with no time zone of its own). */
export const lunchDayName = (date: LocalDate | string, locale: Locale): string =>
  capitalized(
    new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${date}T12:00:00Z`)),
    locale,
  );
