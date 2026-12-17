import type { Locale } from '@thp/i18n';

/** Minutes as whole hours and the minutes left over. */
export const hoursAndMinutes = (total: number) => ({
  hours: Math.floor(total / 60),
  minutes: total % 60,
});

/** A change in points with its sign: +18, -5, 0. */
export const signedPoints = (locale: Locale, change: number): string =>
  new Intl.NumberFormat(locale, { signDisplay: 'exceptZero' }).format(change);
