import { describe, expect, it } from 'vitest';
import { siteAuditJobKind, speedCheckUrls, type LocalDate, type User } from '@thp/domain';
import type { PageSpeedSource, SiteReader } from '@thp/ports';
import {
  aSiteAudit,
  aUser,
  FixedClock,
  FixedPageSpeed,
  FixedSiteReader,
  InMemoryJobQueue,
  InMemorySiteAuditRepository,
  SequentialIdGenerator,
  somePageFacts,
  unwrap,
} from '@thp/testing';
import {
  RequestSiteAudit,
  RunSiteAudit,
  ScheduleSiteAudit,
  SiteAuditHandler,
  type JobHandler,
} from '../src/index.ts';

const owner = aUser({ id: 'owner' as User['id'], role: 'super_admin' });
const teacher = aUser({ role: 'teacher' });
const forbidden = { ok: false, error: { code: 'forbidden' } };
// 4:30 and 5:30 on Dec 4 in Puerto Rico (UTC-4).
const beforeFive = new Date('2026-12-04T08:30:00Z');
const afterFive = new Date('2026-12-04T09:30:00Z');
const today = '2026-12-04' as LocalDate;
const site = 'https://teacherhubpro.com';

const goodPage = somePageFacts({ url: `${site}/en` });
const noHeading = somePageFacts({
  url: `${site}/en/demo`,
  title: 'See TeacherHubPro in a two-minute picture tour',
  h1Count: 0,
});

class ThrowingReader implements SiteReader {
  readonly sample = false;
  readonly siteUrl = site;
  pageUrls(): never {
    throw new Error('socket hang up');
  }
  readPage(): never {
    throw new Error('socket hang up');
  }
}

class ThrowingPageSpeed implements PageSpeedSource {
  readonly sample = false;
  check(): never {
    throw new Error('socket hang up');
  }
}

const setup = (
  options: {
    now?: Date;
    reader?: SiteReader;
    pageSpeed?: PageSpeedSource;
    superAdmins?: readonly User[];
  } = {},
) => {
  const clock = new FixedClock(options.now ?? afterFive);
  const siteAudits = new InMemorySiteAuditRepository();
  const jobs = new InMemoryJobQueue(clock, new SequentialIdGenerator('job'));
  const reader =
    options.reader ??
    new FixedSiteReader([
      { ok: true, value: goodPage },
      { ok: true, value: noHeading },
    ]);
  const pageSpeed = options.pageSpeed ?? new FixedPageSpeed();
  const deps = {
    clock,
    siteAudits,
    jobs,
    siteReader: reader,
    pageSpeed,
    userDirectory: { listByRole: () => Promise.resolve(options.superAdmins ?? [owner]) },
  };
  const run = new RunSiteAudit(deps);
  return {
    clock,
    siteAudits,
    jobs,
    reader,
    pageSpeed,
    run,
    handler: new SiteAuditHandler({ run }),
    schedule: new ScheduleSiteAudit(deps),
    request: new RequestSiteAudit(deps),
  };
};

describe('RunSiteAudit (the audit job)', () => {
  it('reads every page in the sitemap, groups the problems and checks the main pages’ speed', async () => {
    const world = setup();
    const audit = await world.run.execute();
    expect(audit).toMatchObject({ day: today, fetchedAt: afterFive, sample: false });
    expect(unwrap(audit.pages)).toEqual({
      checked: 2,
      issues: [{ issue: 'no_h1', urls: [`${site}/en/demo`] }],
    });
    expect((world.pageSpeed as FixedPageSpeed).asked).toEqual(speedCheckUrls(site));
    expect(unwrap(audit.speed)).toHaveLength(5);
    expect(await world.siteAudits.latest()).toEqual(audit);
  });

  it('marks the audit as sample when either stand-in made it up', async () => {
    const world = setup({ pageSpeed: new FixedPageSpeed(undefined, true) });
    expect((await world.run.execute()).sample).toBe(true);
  });

  it('keeps a sitemap that could not be read, and still checks the speed', async () => {
    const world = setup({ reader: new FixedSiteReader([], { sitemapFails: true }) });
    const audit = await world.run.execute();
    expect(audit.pages).toEqual({ ok: false, error: 'unavailable' });
    expect(audit.speed.ok).toBe(true);
  });

  it('treats a reader or checker that throws as a service that did not answer', async () => {
    const world = setup({ reader: new ThrowingReader(), pageSpeed: new ThrowingPageSpeed() });
    const audit = await world.run.execute();
    expect(audit.pages).toEqual({ ok: false, error: 'unavailable' });
    expect(audit.speed).toEqual({ ok: false, error: 'unavailable' });
  });

  it('counts a page that throws as unreachable', async () => {
    const reader = new FixedSiteReader([{ ok: true, value: goodPage }]);
    reader.readPage = () => Promise.reject(new Error('reset'));
    const audit = await setup({ reader }).run.execute();
    expect(unwrap(audit.pages).issues).toEqual([{ issue: 'unreachable', urls: [`${site}/en`] }]);
  });

  it('fails the speed check as a whole with its reason when no page could be checked', async () => {
    const world = setup({ pageSpeed: new FixedPageSpeed({ ok: false, error: 'not_connected' }) });
    expect((await world.run.execute()).speed).toEqual({ ok: false, error: 'not_connected' });
  });

  it('keeps the pages that were checked when only some failed', async () => {
    const pageSpeed = new FixedPageSpeed();
    const check = pageSpeed.check.bind(pageSpeed);
    pageSpeed.check = (url) =>
      url.endsWith('/es') ? Promise.resolve({ ok: false, error: 'unavailable' }) : check(url);
    const rows = unwrap((await setup({ pageSpeed }).run.execute()).speed);
    expect(rows.find((row) => row.url === `${site}/es`)?.scores).toBeNull();
    expect(rows.find((row) => row.url === `${site}/en`)?.scores?.performance).toBe(90);
  });

  it('runs as a job and reports how many pages it checked', async () => {
    const world = setup();
    unwrap(await world.request.execute({ actor: owner }));
    const claimed = await world.jobs.claimNext([siteAuditJobKind]);
    if (claimed === null) throw new Error('no job');
    // Run as the worker runs it: through the job handler port.
    const handler: JobHandler = world.handler;
    expect(await handler.handle(claimed)).toEqual({ ok: true, value: { checked: 2, issues: 1 } });
    expect(await world.siteAudits.latest()).not.toBeNull();
  });
});

describe('ScheduleSiteAudit (the worker, once a minute)', () => {
  it('waits until 5:00 in Puerto Rico, then starts the audit job once, for a super admin', async () => {
    expect(await setup({ now: beforeFive }).schedule.execute()).toBe('not_due');
    const world = setup();
    expect(await world.schedule.execute()).toBe('started');
    expect(await world.jobs.countUnfinished(siteAuditJobKind)).toBe(1);
    expect(await world.schedule.execute()).toBe('running');
    const job = await world.jobs.claimNext([siteAuditJobKind]);
    expect(job?.ownerId).toBe(owner.id);
  });

  it('waits a week after the last audit', async () => {
    const world = setup();
    await world.siteAudits.save(aSiteAudit({ day: '2026-11-30' as LocalDate }));
    expect(await world.schedule.execute()).toBe('not_due');
  });

  it('starts nothing without a super admin to own the job', async () => {
    expect(await setup({ superAdmins: [] }).schedule.execute()).toBe('no_owner');
  });
});

describe('RequestSiteAudit (Run audit now)', () => {
  it('starts the audit once for a super admin, and says when one is already running', async () => {
    const world = setup();
    expect(await world.request.execute({ actor: owner })).toEqual({ ok: true, value: 'started' });
    expect(await world.request.execute({ actor: owner })).toEqual({ ok: true, value: 'running' });
    expect(await world.jobs.countUnfinished(siteAuditJobKind)).toBe(1);
  });

  it('is only for super admins', async () => {
    const world = setup();
    expect(await world.request.execute({ actor: teacher })).toEqual(forbidden);
    expect(await world.jobs.countUnfinished(siteAuditJobKind)).toBe(0);
  });
});
