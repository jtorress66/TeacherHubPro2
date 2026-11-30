import type { CalendarFeedLabels, FamilyCalendarLabels } from '@thp/application';
import type { Language } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';

/** Link tokens are URL-safe base64; the address may end in .ics for calendar apps. */
const tokenPattern = /^([A-Za-z0-9_-]{32,128})(?:\.ics)?$/u;

/** The token in a calendar address, or null when it cannot be one. */
export function calendarToken(param: string): string | null {
  return tokenPattern.exec(param)?.[1] ?? null;
}

/** The calendar's name and entries in the teacher's saved language. */
export function calendarLabels(language: Language): CalendarFeedLabels {
  const t = createTranslator(isLocale(language) ? language : 'en');
  return {
    calendarName: t('calendarFeed.calendarName'),
    untitledPlan: t('calendarFeed.untitledPlan'),
    due: (title, className) => t('calendarFeed.due', { title, className }),
    noSchool: (title) => t('schoolNews.noSchoolEntry', { title }),
  };
}

/** The address a family's phone subscribes to for their school's calendar. */
export const familyCalendarUrl = (appUrl: string, token: string, locale: Locale): string =>
  `${appUrl.replace(/^https?:/u, 'webcal:')}/api/calendar/family/${encodeURIComponent(token)}.ics?lang=${locale}`;

/** A family's school calendar: its name and "no school" entries in the link's language. */
export function familyCalendarLabels(locale: Locale): FamilyCalendarLabels {
  const t = createTranslator(locale);
  return {
    calendarName: (school) => t('schoolNews.feedName', { school }),
    noSchool: (title) => t('schoolNews.noSchoolEntry', { title }),
  };
}

export const calendarHeaders = {
  'Content-Type': 'text/calendar; charset=utf-8',
  'Content-Disposition': 'inline; filename="teacherhubpro.ics"',
  'Cache-Control': 'private, max-age=300',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
} as const;
