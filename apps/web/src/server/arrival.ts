import { arrivalFrom, encodeArrival } from '@thp/domain';

/**
 * How a visitor first found the website (a Google search, a LinkedIn post, a tagged link…), with
 * nothing about the person, kept until they write to us or make an account.
 */
export const ARRIVAL_COOKIE = 'thp_arrival';

export const arrivalCookieOptions = {
  path: '/',
  maxAge: 90 * 24 * 60 * 60,
  httpOnly: true,
  sameSite: 'lax',
} as const;

/**
 * The cookie value for a first visit, or null: when one is already kept (the first arrival
 * counts) or the browser sends Global Privacy Control (`Sec-GPC: 1`).
 */
export function firstArrival(visit: {
  readonly url: string;
  readonly referrer: string | null;
  readonly alreadyKept: boolean;
  readonly privacySignal: string | null;
}): string | null {
  if (visit.alreadyKept || visit.privacySignal?.trim() === '1') return null;
  const url = new URL(visit.url);
  const tag = (name: string) => url.searchParams.get(name);
  return encodeArrival(
    arrivalFrom({
      referrer: visit.referrer,
      ownHost: url.hostname,
      path: url.pathname,
      utmSource: tag('utm_source'),
      utmMedium: tag('utm_medium'),
      utmCampaign: tag('utm_campaign'),
    }),
  );
}
