import { describe, expect, it } from 'vitest';
import {
  BingWebmaster,
  GooglePageSpeed,
  GoogleSearchConsole,
  SamplePageSpeed,
  SampleSearchSource,
  SampleSiteReader,
  UnconnectedPageSpeed,
  UnconnectedSearchSource,
  WebSiteReader,
} from '@thp/adapters';
import { FixedClock } from '@thp/testing';
import type { SeoConfig } from './config.ts';
import { searchSources, siteAuditSources } from './container.ts';

const clock = new FixedClock(new Date('2026-12-04T10:00:00Z'));
const audit = {
  site: { provider: 'sample', siteUrl: 'https://teacherhubpro.com' },
  pageSpeed: { provider: 'sample' },
} as const satisfies Pick<SeoConfig, 'site' | 'pageSpeed'>;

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
        ...audit,
      },
      clock,
    );
    expect(google).toBeInstanceOf(GoogleSearchConsole);
    expect(bing).toBeInstanceOf(BingWebmaster);
  });

  it('uses sample numbers or "not connected" without keys', () => {
    const samples = searchSources(
      { google: { provider: 'sample' }, bing: { provider: 'sample' }, ...audit },
      clock,
    );
    expect(samples.every((source) => source instanceof SampleSearchSource)).toBe(true);
    expect(samples.map((source) => source.source)).toEqual(['google', 'bing']);
    const off = searchSources(
      { google: { provider: 'off' }, bing: { provider: 'off' }, ...audit },
      clock,
    );
    expect(off.every((source) => source instanceof UnconnectedSearchSource)).toBe(true);
    expect(off.map((source) => source.source)).toEqual(['google', 'bing']);
  });
});

describe('siteAuditSources', () => {
  const engines = { google: { provider: 'off' }, bing: { provider: 'off' } } as const;

  it('reads the real website and asks PageSpeed Insights with its key in production', () => {
    const { siteReader, pageSpeed } = siteAuditSources({
      ...engines,
      site: { provider: 'web', siteUrl: 'https://teacherhubpro.com' },
      pageSpeed: { provider: 'google', apiKey: 'key' },
    });
    expect(siteReader).toBeInstanceOf(WebSiteReader);
    expect(siteReader.siteUrl).toBe('https://teacherhubpro.com');
    expect(pageSpeed).toBeInstanceOf(GooglePageSpeed);
  });

  it('uses the made-up site and speeds, or "not connected" without a key', () => {
    const samples = siteAuditSources({ ...engines, ...audit });
    expect(samples.siteReader).toBeInstanceOf(SampleSiteReader);
    expect(samples.pageSpeed).toBeInstanceOf(SamplePageSpeed);
    const off = siteAuditSources({ ...engines, ...audit, pageSpeed: { provider: 'off' } });
    expect(off.pageSpeed).toBeInstanceOf(UnconnectedPageSpeed);
  });
});
