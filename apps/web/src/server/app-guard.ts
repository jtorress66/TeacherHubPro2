import { isLocale } from '@thp/i18n';

/**
 * A cheap check for signed-out visitors of the app, before any page runs. Every app page still
 * validates the session on the server; this only spares a round trip. A visitor whose sample
 * school has ended (its session cookie is gone, the sample one is not) is told so instead.
 */
export function signedOutRedirect(
  pathname: string,
  hasSessionCookie: boolean,
  hadSampleSchool = false,
): string | null {
  const [, locale, section] = pathname.split('/');
  if (hasSessionCookie || !isLocale(locale) || section !== 'app') return null;
  return hadSampleSchool ? `/${locale}/try?ended=1` : `/${locale}/login`;
}
