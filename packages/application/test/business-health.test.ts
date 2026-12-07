import { describe, expect, it } from 'vitest';
import { err, healthJobKind, ok, type LocalDate, type User } from '@thp/domain';
import {
  aUser,
  FakeAiCostSource,
  FakeGrowthMetrics,
  FakeIncomeSource,
  FakeMonthToDateBill,
  FixedClock,
  InMemoryBusinessHealthRepository,
  InMemoryJobQueue,
  SequentialIdGenerator,
} from '@thp/testing';
import {
  GetBusinessHealth,
  HealthRefreshHandler,
  RefreshBusinessHealth,
  RemoveFixedCost,
  RequestHealthRefresh,
  SaveFixedCost,
} from '../src/index.ts';

// Monday 2026-12-07, 10:30 in Puerto Rico.
const now = new Date('2026-12-07T14:30:00Z');
const founder = aUser({ id: 'founder' as User['id'], role: 'super_admin' });
const teacher = aUser({ id: 'teacher' as User['id'] });

const setup = (
  overrides: {
    income?: FakeIncomeSource;
    claude?: FakeAiCostSource;
    bunny?: FakeMonthToDateBill;
    growth?: FakeGrowthMetrics;
  } = {},
) => {
  const clock = new FixedClock(now);
  return {
    clock,
    health: new InMemoryBusinessHealthRepository(),
    income:
      overrides.income ??
      new FakeIncomeSource(ok({ grossCents: 4995, feeCents: 175, refundCents: 0 })),
    aiCost: overrides.claude ?? new FakeAiCostSource(ok(312)),
    hostingBill: overrides.bunny ?? new FakeMonthToDateBill(ok(120)),
    growth: overrides.growth ?? new FakeGrowthMetrics(),
    jobs: new InMemoryJobQueue(clock, new SequentialIdGenerator('job')),
    ids: new SequentialIdGenerator('cost'),
  };
};

describe('RefreshBusinessHealth', () => {
  it('reads this week and last week from each source, once a day', async () => {
    const deps = setup();
    const refresh = new RefreshBusinessHealth(deps);
    expect(await refresh.execute()).toBe('refreshed');
    expect(await refresh.execute()).toBe('not_due');

    const weeks = await deps.health.recentWeeks(5);
    expect(weeks.map((w) => w.week)).toEqual(['2026-12-07', '2026-11-30']);
    expect(weeks[0]).toMatchObject({
      income: { grossCents: 4995, feeCents: 175, refundCents: 0 },
      // Anthropic reports only finished UTC days, and Monday has none yet.
      claudeCents: null,
      // The first Bunny reading has nothing before it to compare with.
      bunnyCents: null,
      sources: { income: 'live', claude: 'starting', bunny: 'starting' },
      updatedAt: now,
    });
    // This week runs from Monday 00:00 Puerto Rico time until now; last week is whole.
    expect(deps.income instanceof FakeIncomeSource && deps.income.asked).toEqual([
      { from: new Date('2026-11-30T04:00:00Z'), to: new Date('2026-12-07T04:00:00Z') },
      { from: new Date('2026-12-07T04:00:00Z'), to: now },
    ]);
    // Anthropic's cost report counts finished UTC days: last week's seven, none yet this Monday.
    expect(deps.aiCost instanceof FakeAiCostSource && deps.aiCost.asked).toEqual([
      { from: new Date('2026-11-30T00:00:00Z'), to: new Date('2026-12-07T00:00:00Z') },
    ]);
  });

  it('asks for the Claude bill up to the last finished UTC day of the week', async () => {
    const deps = setup();
    deps.clock.advanceBy(2 * 24 * 60 * 60 * 1000); // Wednesday 2026-12-09, 10:30 in Puerto Rico
    await new RefreshBusinessHealth(deps).execute();
    expect(deps.aiCost instanceof FakeAiCostSource && deps.aiCost.asked).toEqual([
      { from: new Date('2026-11-30T00:00:00Z'), to: new Date('2026-12-07T00:00:00Z') },
      { from: new Date('2026-12-07T00:00:00Z'), to: new Date('2026-12-09T00:00:00Z') },
    ]);
    expect((await deps.health.recentWeeks(1))[0]).toMatchObject({
      claudeCents: 312,
      sources: { claude: 'live' },
    });
  });

  it('counts what a month-to-date bill grew by since the day before the week', async () => {
    const bunny = new FakeMonthToDateBill(ok(150));
    const deps = setup({ bunny });
    await deps.health.saveBillReading({ day: '2026-12-06' as LocalDate, monthCents: 100 });
    await new RefreshBusinessHealth(deps).execute();
    expect((await deps.health.recentWeeks(1))[0]).toMatchObject({
      bunnyCents: 50,
      sources: { bunny: 'live' },
    });
  });

  it('says which sources are not connected, did not answer, or are samples', async () => {
    const deps = setup({
      income: new FakeIncomeSource(err('not_connected')),
      claude: new FakeAiCostSource(err('unavailable')),
      bunny: new FakeMonthToDateBill(ok(10), true),
    });
    await new RefreshBusinessHealth(deps).execute();
    expect((await deps.health.recentWeeks(1))[0]).toMatchObject({
      income: null,
      claudeCents: null,
      sources: { income: 'not_connected', claude: 'unavailable', bunny: 'sample' },
    });
  });

  it('waits until 6:00 Puerto Rico time', async () => {
    const deps = setup();
    deps.clock.advanceBy(-5 * 60 * 60 * 1000); // 09:30 UTC, 5:30 in Puerto Rico
    expect(await new RefreshBusinessHealth(deps).execute()).toBe('not_due');
  });
});

describe('RequestHealthRefresh and HealthRefreshHandler', () => {
  it('lets only a super admin ask for fresh numbers now, which the worker reads', async () => {
    const deps = setup();
    expect(await new RequestHealthRefresh(deps).execute({ actor: teacher })).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    });
    expect(await new RequestHealthRefresh(deps).execute({ actor: founder })).toEqual(ok(true));
    expect(await deps.jobs.countUnfinished(healthJobKind)).toBe(1);

    // Already refreshed today: the button still reads them again.
    await new RefreshBusinessHealth(deps).execute();
    const handler = new HealthRefreshHandler(deps);
    expect(handler.kind).toBe(healthJobKind);
    expect(await handler.handle()).toEqual(ok({ status: 'refreshed' }));
  });
});

describe('fixed costs', () => {
  it('lets a super admin add and remove monthly costs, checked', async () => {
    const deps = setup();
    const save = new SaveFixedCost(deps);
    expect(await save.execute({ actor: teacher, name: 'Render', dollars: '25' })).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    });
    expect(await save.execute({ actor: founder, name: 'Render', dollars: 'abc' })).toMatchObject({
      ok: false,
      error: { field: 'dollars' },
    });
    const render = await save.execute({ actor: founder, name: 'Render', dollars: '25' });
    expect(render).toMatchObject({ ok: true, value: { name: 'Render', monthlyCents: 2500 } });
    expect(await deps.health.listFixedCosts()).toHaveLength(1);

    const remove = new RemoveFixedCost(deps);
    expect((await remove.execute({ actor: teacher, id: 'cost-1' })).ok).toBe(false);
    expect(await remove.execute({ actor: founder, id: 'cost-1' })).toEqual(ok(true));
    expect(await deps.health.listFixedCosts()).toEqual([]);
  });
});

describe('GetBusinessHealth', () => {
  it('shows the weeks with their profit, the monthly income, and sign-ups by channel', async () => {
    const deps = setup({
      growth: new FakeGrowthMetrics({
        signups: [
          { at: new Date('2026-12-07T12:00:00Z'), channel: 'linkedin' },
          { at: new Date('2026-12-07T13:00:00Z'), channel: 'linkedin' },
          { at: new Date('2026-11-20T13:00:00Z'), channel: 'google' },
          { at: new Date('2026-10-01T13:00:00Z'), channel: 'google' },
        ],
        customers: [{ channel: 'google', count: 3 }],
        subscriptions: [
          { planId: 'individual_monthly', quantity: 1 },
          { planId: 'school', quantity: 10 },
        ],
      }),
    });
    await new SaveFixedCost(deps).execute({ actor: founder, name: 'Render', dollars: '52' });
    await new RefreshBusinessHealth(deps).execute();

    const view = await new GetBusinessHealth(deps).execute({ actor: founder });
    expect(view.ok).toBe(true);
    if (!view.ok) return;
    expect(view.value.fixedWeeklyCents).toBe(1200);
    expect(view.value.weeks[0]).toMatchObject({
      week: { week: '2026-12-07' },
      // Nothing known yet this Monday for Claude or Bunny.
      profit: { cents: 4995 - 175 - 1200, complete: false },
    });
    expect(view.value.monthlyRecurringCents).toBe(999 + 6000);
    expect(view.value.payingSubscriptions).toBe(2);
    expect(view.value.signupsThisWeek).toEqual([{ channel: 'linkedin', count: 2 }]);
    expect(view.value.signupsLastFourWeeks).toEqual([
      { channel: 'linkedin', count: 2 },
      { channel: 'google', count: 1 },
    ]);
    expect(view.value.customers).toEqual([{ channel: 'google', count: 3 }]);
    expect(view.value.lastRefreshedAt).toEqual(now);

    expect(await new GetBusinessHealth(deps).execute({ actor: teacher })).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    });
  });
});
