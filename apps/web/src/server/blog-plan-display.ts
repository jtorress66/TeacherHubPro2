import { businessTimeZone } from '@thp/domain';
import type { Locale } from '@thp/i18n';

// The content plan's times and costs as people read them. Times are Puerto Rico time,
// where the plan runs.

/** "Tuesday, December 8 at 7:00 AM" in Puerto Rico time. */
export const publishSlotLabel = (slot: Date, locale: Locale): string =>
  new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: businessTimeZone,
  }).format(slot);

/** Millionths of a dollar as dollars and cents. */
export const aiCostLabel = (micros: number, locale: Locale): string =>
  new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format(micros / 1_000_000);

/** An hour of the day as a clock time: "7:00 AM", "19:00". */
export const hourLabel = (hour: number, locale: Locale): string =>
  new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(
    new Date(Date.UTC(2026, 0, 1, hour)),
  );
