import { describe, expect, it } from 'vitest';
import { almostPageOne, seoWindows, type LocalDate } from '@thp/domain';
import type { SearchPerformanceSource } from '@thp/ports';
import { searchPerformanceSourceContract } from '@thp/testing';
import { SampleSearchSource, UnconnectedSearchSource } from '../src/seo/local-search-sources.ts';

const windows = seoWindows('2026-12-04' as LocalDate);
/** Asked through the port, as the use case asks. */
const sample = (
  ...args: ConstructorParameters<typeof SampleSearchSource>
): SearchPerformanceSource => new SampleSearchSource(...args);

describe('SampleSearchSource', () => {
  searchPerformanceSourceContract(
    'SampleSearchSource',
    () => new SampleSearchSource('google'),
    () => new SampleSearchSource('google', { refuse: true }),
  );

  it('is marked as sample numbers', () => {
    expect(new SampleSearchSource('bing').sample).toBe(true);
    expect(new SampleSearchSource('bing').source).toBe('bing');
  });

  it('gives the same numbers every time, so screens and tests are stable', async () => {
    const source = sample('google');
    expect(await source.performance(windows)).toEqual(await source.performance(windows));
  });

  it('has searches almost on page 1 for Google, and no positions for Bing', async () => {
    const google = await sample('google').performance(windows);
    expect(google.ok && almostPageOne(google.value.queries, 5).length).toBeGreaterThan(0);
    const bing = await sample('bing').performance(windows);
    expect(bing.ok && bing.value.queries.every((row) => row.position === null)).toBe(true);
    expect(bing.ok && bing.value.current.position).toBeNull();
  });
});

describe('UnconnectedSearchSource', () => {
  it('says the search engine is not connected yet', async () => {
    const source: SearchPerformanceSource = new UnconnectedSearchSource('bing');
    expect(source.source).toBe('bing');
    expect(source.sample).toBe(false);
    expect(await source.performance(windows)).toEqual({ ok: false, error: 'not_connected' });
  });
});
