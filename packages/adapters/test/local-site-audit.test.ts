import { describe, expect, it } from 'vitest';
import { auditSite, type PageRead } from '@thp/domain';
import type { PageSpeedSource, SiteReader } from '@thp/ports';
import { pageSpeedSourceContract, siteReaderContract } from '@thp/testing';
import {
  SamplePageSpeed,
  SampleSiteReader,
  UnconnectedPageSpeed,
} from '../src/seo/local-site-audit.ts';

const site = 'https://teacherhubpro.com';

describe('SampleSiteReader', () => {
  siteReaderContract('SampleSiteReader', () => new SampleSiteReader(`${site}/`), `${site}/gone`);

  it('is a sample site with a few typical problems to show', async () => {
    const reader: SiteReader = new SampleSiteReader(site);
    expect(reader.sample).toBe(true);
    const urls = await reader.pageUrls();
    const reads: PageRead[] = await Promise.all(
      (urls.ok ? urls.value : []).map((url) => reader.readPage(url)),
    );
    expect(auditSite(reads).issues.map((i) => i.issue)).toEqual(
      expect.arrayContaining(['error_status', 'short_description', 'no_h1', 'thin_content']),
    );
  });
});

describe('SamplePageSpeed', () => {
  pageSpeedSourceContract(
    'SamplePageSpeed',
    () => new SamplePageSpeed(),
    () => new SamplePageSpeed({ refuse: true }),
  );

  it('is marked as sample and gives the same numbers for a page every time', async () => {
    const source: PageSpeedSource = new SamplePageSpeed();
    expect(source.sample).toBe(true);
    expect(await source.check(`${site}/en`)).toEqual(await source.check(`${site}/en`));
  });
});

describe('UnconnectedPageSpeed', () => {
  it('says PageSpeed Insights is not connected yet', async () => {
    const source: PageSpeedSource = new UnconnectedPageSpeed();
    expect(source.sample).toBe(false);
    expect(await source.check(`${site}/en`)).toEqual({ ok: false, error: 'not_connected' });
  });
});
