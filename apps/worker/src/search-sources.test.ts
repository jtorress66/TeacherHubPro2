import { describe, expect, it } from 'vitest';
import {
  BingWebmaster,
  GoogleSearchConsole,
  SampleSearchSource,
  UnconnectedSearchSource,
} from '@thp/adapters';
import { FixedClock } from '@thp/testing';
import { searchSources } from './container.ts';

const clock = new FixedClock(new Date('2026-12-04T10:00:00Z'));

describe('searchSources', () => {
  it('uses the real search engines when their keys are set', () => {
    const [google, bing] = searchSources(
      {
        google: {
          provider: 'google',
          clientEmail: 'seo@example.iam.gserviceaccount.com',
          privateKey: 'key',
          siteUrl: 'sc-domain:teacherhubpro.com',
        },
        bing: { provider: 'bing', apiKey: 'key', siteUrl: 'https://teacherhubpro.com/' },
      },
      clock,
    );
    expect(google).toBeInstanceOf(GoogleSearchConsole);
    expect(bing).toBeInstanceOf(BingWebmaster);
  });

  it('uses sample numbers or "not connected" without keys', () => {
    const samples = searchSources(
      { google: { provider: 'sample' }, bing: { provider: 'sample' } },
      clock,
    );
    expect(samples.every((source) => source instanceof SampleSearchSource)).toBe(true);
    expect(samples.map((source) => source.source)).toEqual(['google', 'bing']);
    const off = searchSources({ google: { provider: 'off' }, bing: { provider: 'off' } }, clock);
    expect(off.every((source) => source instanceof UnconnectedSearchSource)).toBe(true);
    expect(off.map((source) => source.source)).toEqual(['google', 'bing']);
  });
});
