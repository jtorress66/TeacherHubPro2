import { describe, expect, it } from 'vitest';
import { err, ok, type BriefAction, type LocalDate, type User } from '@thp/domain';
import type { AiCostMeter, BriefRequest, BriefWriter, UserDirectory } from '@thp/ports';
import {
  aUser,
  FakeMailer,
  fakeMailTemplates,
  FixedBusinessMetrics,
  FixedClock,
  InMemoryAiSpendLedger,
  InMemoryBusinessBriefRepository,
  InMemorySeoReportRepository,
  anSeoReport,
  unwrap,
} from '@thp/testing';
import { GetBusinessAssistant, RequestBusinessBrief, RunDailyBrief } from '../src/index.ts';

// 6:30 and 7:30 on Dec 3 in Puerto Rico (UTC-4).
const beforeSeven = new Date('2026-12-03T10:30:00Z');
const afterSeven = new Date('2026-12-03T11:30:00Z');
const today = '2026-12-03' as LocalDate;

const owner = aUser({
  id: 'owner' as User['id'],
  role: 'super_admin',
  email: 'owner@thp.com',
  language: 'es',
});
const partner = aUser({
  id: 'partner' as User['id'],
  role: 'super_admin',
  email: 'partner@thp.com',
});
const teacher = aUser({ role: 'teacher' });

const actions: BriefAction[] = [{ title: 'Follow up', why: 'A school asked.', target: 'leads' }];

class ScriptedWriter implements BriefWriter {
  readonly requests: BriefRequest[] = [];
  constructor(
    private readonly meter: CountingMeter,
    private readonly fails = false,
  ) {}
  write(request: BriefRequest) {
    this.requests.push(request);
    this.meter.spend(16_000);
    return Promise.resolve(
      this.fails
        ? err({ code: 'ai_unavailable' as const })
        : ok({ summary: 'Quiet day.', actions }),
    );
  }
}

class CountingMeter implements AiCostMeter {
  private total = 0;
  spend(micros: number) {
    this.total += micros;
  }
  start() {
    this.total = 0;
  }
  spentMicros() {
    return this.total;
  }
}

const setup = (
  options: {
    now?: Date;
    fails?: boolean;
    supers?: User[];
    capCents?: number;
    briefTo?: string | null;
  } = {},
) => {
  const clock = new FixedClock(options.now ?? afterSeven);
  const briefs = new InMemoryBusinessBriefRepository();
  const ledger = new InMemoryAiSpendLedger();
  const meter = new CountingMeter();
  const writer = new ScriptedWriter(meter, options.fails);
  const mailer = new FakeMailer();
  const seoReports = new InMemorySeoReportRepository();
  const supers = options.supers ?? [owner, partner];
  const users: Pick<UserDirectory, 'listByRole'> = {
    listByRole: (role) => Promise.resolve(role === 'super_admin' ? supers : []),
  };
  const deps = {
    briefs,
    seoReports,
    aiSpend: ledger,
    businessMetrics: new FixedBusinessMetrics(),
    briefWriter: writer,
    meter,
    userDirectory: users,
    mailer,
    mailTemplates: fakeMailTemplates,
    clock,
    capCents: options.capCents ?? 2500,
    appUrl: 'https://teacherhubpro.com',
    briefTo: options.briefTo === undefined ? 'owner@thp.com' : options.briefTo,
  };
  return {
    clock,
    briefs,
    seoReports,
    ledger,
    writer,
    mailer,
    run: new RunDailyBrief(deps),
    request: new RequestBusinessBrief(deps),
    get: new GetBusinessAssistant(deps),
  };
};

describe('RunDailyBrief (the worker, once a minute)', () => {
  it('gives the AI the search numbers collected today, leaving out older ones and failures', async () => {
    const world = setup();
    await world.seoReports.save(anSeoReport({ day: today }));
    await world.seoReports.save(anSeoReport({ source: 'bing', day: '2026-12-01' as LocalDate }));
    expect(await world.run.execute()).toBe('written');
    const seo = world.writer.requests[0]?.seo ?? [];
    expect(seo.map((s) => s.source)).toEqual(['google']);
    expect(seo[0]?.last28Days.clicks).toBe(120);
  });

  it('waits until 7:00 in Puerto Rico', async () => {
    const world = setup({ now: beforeSeven });
    expect(await world.run.execute()).toBe('not_due');
    expect(world.writer.requests).toEqual([]);
  });

  it('writes the day’s brief once, in the owner’s language, and emails only the owner', async () => {
    // The owner is not the first super admin; other super admins never get the brief.
    const world = setup({ supers: [partner, owner] });
    expect(await world.run.execute()).toBe('written');
    expect(await world.run.execute()).toBe('done');
    expect(world.writer.requests).toHaveLength(1);
    expect(world.writer.requests[0]?.language).toBe('es');
    const brief = await world.briefs.findByDay(today);
    expect(brief).toMatchObject({
      status: 'ready',
      summary: 'Quiet day.',
      actions,
      costMicros: 16_000,
    });
    expect(world.mailer.outbox.map((m) => m.to)).toEqual(['owner@thp.com']);
    expect(world.mailer.outbox[0]?.text).toContain(
      'https://teacherhubpro.com/es/app/super-admin/assistant',
    );
  });

  it('emails no one when no brief address is set, but still writes the brief', async () => {
    const world = setup({ briefTo: null });
    expect(await world.run.execute()).toBe('written');
    expect(world.mailer.outbox).toEqual([]);
  });

  it('records what the AI cost against the month', async () => {
    const world = setup();
    await world.run.execute();
    expect(await world.ledger.spentInMonth('2026-12')).toBe(16_000);
    expect(world.ledger.entries[0]?.feature).toBe('brief');
  });

  it('keeps a failed brief failed (no retry loop that spends money), still counting its cost', async () => {
    const world = setup({ fails: true });
    expect(await world.run.execute()).toBe('failed');
    expect(await world.run.execute()).toBe('done');
    expect(world.writer.requests).toHaveLength(1);
    expect((await world.briefs.findByDay(today))?.status).toBe('failed');
    expect(await world.ledger.spentInMonth('2026-12')).toBe(16_000);
    expect(world.mailer.outbox).toEqual([]);
  });

  it('writes nothing once the month’s budget is used up', async () => {
    const world = setup({ capCents: 1 });
    expect(await world.run.execute()).toBe('over_budget');
    expect(world.writer.requests).toEqual([]);
  });

  it('writes a brief asked for before 7:00', async () => {
    const world = setup({ now: beforeSeven });
    unwrap(await world.request.execute({ actor: owner }));
    expect(await world.run.execute()).toBe('written');
  });
});

describe('RequestBusinessBrief (the "Write today’s brief now" button)', () => {
  it('is for super admins only', async () => {
    const world = setup();
    expect(await world.request.execute({ actor: teacher })).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    });
  });

  it('asks for today’s brief, and says when it already exists', async () => {
    const world = setup();
    expect(unwrap(await world.request.execute({ actor: owner }))).toBe('requested');
    expect(unwrap(await world.request.execute({ actor: owner }))).toBe('exists');
  });

  it('lets a failed brief be asked for again', async () => {
    const world = setup({ fails: true });
    await world.run.execute();
    expect(unwrap(await world.request.execute({ actor: owner }))).toBe('requested');
  });

  it('is refused once the month’s budget is used up', async () => {
    const world = setup({ capCents: 1 });
    expect(unwrap(await world.request.execute({ actor: owner }))).toBe('over_budget');
  });
});

describe('GetBusinessAssistant (the page)', () => {
  it('is for super admins only', async () => {
    const world = setup();
    expect((await world.get.execute({ actor: teacher })).ok).toBe(false);
  });

  it('shows the recent briefs, today’s date, and the month’s spending against the cap', async () => {
    const world = setup();
    await world.run.execute();
    const page = unwrap(await world.get.execute({ actor: owner }));
    expect(page.today).toBe(today);
    expect(page.briefs.map((b) => b.day)).toEqual([today]);
    expect(page.spentMicros).toBe(16_000);
    expect(page.capCents).toBe(2500);
  });
});
