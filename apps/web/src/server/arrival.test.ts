import { describe, expect, it } from 'vitest';
import { decodeArrival } from '@thp/domain';
import { ARRIVAL_COOKIE, arrivalCookieOptions, firstArrival } from './arrival.ts';

const visit = (overrides: Partial<Parameters<typeof firstArrival>[0]> = {}) =>
  firstArrival({
    url: 'https://teacherhubpro.com/en/pricing?utm_source=linkedin&utm_campaign=launch',
    referrer: 'https://www.google.com/',
    alreadyKept: false,
    privacySignal: null,
    ...overrides,
  });

describe('how a visitor first found the website', () => {
  it('is worked out on the first visit and kept in a cookie scripts cannot read, for 90 days', () => {
    const kept = visit();
    expect(kept === null ? null : decodeArrival(kept)).toEqual({
      channel: 'linkedin',
      site: null,
      campaign: 'launch',
      landing: '/en/pricing',
    });
    expect(ARRIVAL_COOKIE).toBe('thp_arrival');
    expect(arrivalCookieOptions).toEqual({
      path: '/',
      maxAge: 90 * 24 * 60 * 60,
      httpOnly: true,
      sameSite: 'lax',
    });
  });

  it('reads the referrer when the link has no campaign tags', () => {
    const kept = visit({ url: 'https://teacherhubpro.com/es' });
    expect(kept === null ? null : decodeArrival(kept)?.channel).toBe('google');
  });

  it('keeps the first arrival: a later visit never replaces it', () => {
    expect(visit({ alreadyKept: true })).toBeNull();
  });

  it('keeps nothing when the browser asks not to be tracked (Global Privacy Control)', () => {
    expect(visit({ privacySignal: '1' })).toBeNull();
    expect(visit({ privacySignal: '0' })).not.toBeNull();
  });
});
