import { describe, expect, it } from 'vitest';
import { seoJobKinds, seoWindows, siteAuditJobKind, type LocalDate, type User } from '@thp/domain';
import type { SearchPerformanceSource } from '@thp/ports';
import {
  anSeoReport,
  aSiteAudit,
  aUser,
  FixedClock,
  FixedSearchSource,
  InMemoryJobQueue,
  InMemorySeoReportRepository,
  InMemorySiteAuditRepository,
  SequentialIdGenerator,
  unwrap,
} from '@thp/testing';
import {
  CollectSeoData,
  GetSeoOverview,
  RequestSeoRefresh,
  SeoCollectHandler,
  type JobHandler,
} from '../src/index.ts';

const owner = aUser({ id: 'owner' as User['id'], role: 'super_admin' });
const teacher = aUser({ role: 'teacher' });
const forbidden = { ok: false, error: { code: 'forbidden' } };
// 5:30 and 6:30 on Dec 4 in Puerto Rico (UTC-4).
const beforeSix = new Date('2026-12-04T09:30:00Z');
const afterSix = new Date('2026-12-04T10:30:00Z');
const today = '2026-12-04' as LocalDate;

class ThrowingSource implements SearchPerformanceSource {
  readonly source = 'bing';
  readonly sample = false;
  performance(): never {
    throw new Error('socket hang up');
  }
}

const setup = (options: { now?: Date; bing?: SearchPerformanceSource } = {}) => {
  const clock = new FixedClock(options.now ?? afterSix);
  const google = new FixedSearchSource('google');
  const bing = options.bing ?? new FixedSearchSource('bing', undefined, true);
  const seoReports = new InMemorySeoReportRepository();
  const jobs = new InMemoryJobQueue(clock, new SequentialIdGenerator('job'));
  const siteAudits = new InMemorySiteAuditRepository();
  const deps = { clock, seoReports, siteAudits, jobs, searchSources: [google, bing] };
  const collect = new CollectSeoData(deps);
  return {
    clock,
    google,
    seoReports,
    siteAudits,
    jobs,
    collect,
    handler: new SeoCollectHandler({ collect }),
    refresh: new RequestSeoRefresh(deps),
    overview: new GetSeoOverview(deps),
  };
};

describe('CollectSeoData (the worker, once a minute)', () => {
  it('waits until 6:00 in Puerto Rico', async () => {
    const world = setup({ now: beforeSix });
    expect(await world.collect.execute()).toEqual({ google: 'not_due', bing: 'not_due' });
    expect(world.google.asked).toEqual([]);
  });

  it('collects each source once a day for today’s windows, marking sample numbers', async () => {
    const world = setup();
    expect(await world.collect.execute()).toEqual({ google: 'collected', bing: 'collected' });
    expect(world.google.asked).toEqual([seoWindows(today)]);
    const google = await world.seoReports.latest('google');
    expect(google).toMatchObject({ day: today, fetchedAt: afterSix, sample: false });
    expect((await world.seoReports.latest('bing'))?.sample).toBe(true);

    expect(await world.collect.execute()).toEqual({ google: 'not_due', bing: 'not_due' });
    expect(world.google.asked).toHaveLength(1);
  });

  it('keeps a failing source’s error, still collects the other, and waits for tomorrow', async () => {
    const world = setup({
      bing: new FixedSearchSource('bing', { ok: false, error: 'unauthorized' }),
    });
    expect(await world.collect.execute()).toEqual({ google: 'collected', bing: 'failed' });
    expect((await world.seoReports.latest('bing'))?.result).toEqual({
      ok: false,
      error: 'unauthorized',
    });
    expect(await world.collect.execute()).toEqual({ google: 'not_due', bing: 'not_due' });
  });

  it('counts a source that throws as not answering, without stopping the others', async () => {
    const world = setup({ bing: new ThrowingSource() });
    expect(await world.collect.execute()).toEqual({ google: 'collected', bing: 'failed' });
    expect((await world.seoReports.latest('bing'))?.result).toEqual({
      ok: false,
      error: 'unavailable',
    });
  });

  it('collects again when asked, even after today’s numbers are in', async () => {
    const world = setup();
    await world.collect.execute();
    expect(await world.collect.execute({ force: true })).toEqual({
      google: 'collected',
      bing: 'collected',
    });
    expect(world.google.asked).toHaveLength(2);
  });
});

describe('RequestSeoRefresh (the Refresh now button)', () => {
  it('lets only a super admin ask', async () => {
    const world = setup();
    expect(await world.refresh.execute({ actor: teacher })).toEqual(forbidden);
    expect(await world.jobs.countUnfinished(seoJobKinds.collect)).toBe(0);
  });

  it('starts one collection job, not a second while the first is waiting', async () => {
    const world = setup();
    expect(unwrap(await world.refresh.execute({ actor: owner }))).toBe('started');
    expect(unwrap(await world.refresh.execute({ actor: owner }))).toBe('running');
    expect(await world.jobs.countUnfinished(seoJobKinds.collect)).toBe(1);
  });

  it('collects every source again when the job runs', async () => {
    const world = setup();
    await world.collect.execute();
    await world.refresh.execute({ actor: owner });
    const claimed = await world.jobs.claimNext([seoJobKinds.collect]);
    if (claimed === null) throw new Error('no job');
    // Run as the worker runs it: through the job handler port.
    const handler: JobHandler = world.handler;
    expect(await handler.handle(claimed)).toEqual({
      ok: true,
      value: { google: 'collected', bing: 'collected' },
    });
    expect(world.google.asked).toHaveLength(2);
  });
});

describe('GetSeoOverview (the SEO page)', () => {
  it('lets only a super admin see it', async () => {
    const world = setup();
    expect(await world.overview.execute({ actor: teacher })).toEqual(forbidden);
  });

  it('shows each source’s newest report, or none yet, and whether a refresh is running', async () => {
    const world = setup();
    const google = anSeoReport({ day: today });
    await world.seoReports.save(google);
    await world.refresh.execute({ actor: owner });
    expect(unwrap(await world.overview.execute({ actor: owner }))).toEqual({
      sources: [
        { source: 'google', report: google, windows: seoWindows(today) },
        { source: 'bing', report: null, windows: null },
      ],
      refreshing: true,
      audit: null,
      auditing: false,
    });
  });

  it('shows the newest site audit, and whether one is running', async () => {
    const world = setup();
    const audit = aSiteAudit();
    await world.siteAudits.save(audit);
    await world.jobs.enqueue({
      schoolId: owner.schoolId,
      ownerId: owner.id,
      kind: siteAuditJobKind,
      payload: {},
    });
    expect(unwrap(await world.overview.execute({ actor: owner }))).toMatchObject({
      audit,
      auditing: true,
      refreshing: false,
    });
  });
});
