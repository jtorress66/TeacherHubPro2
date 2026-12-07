import {
  addDays,
  billCentsBetween,
  businessTimeZone,
  checkFixedCost,
  compareDates,
  healthJobKind,
  healthRefreshIsDue,
  healthWeekOf,
  instantIn,
  localDateIn,
  monthlyValueCents,
  ok,
  weekProfit,
  weeklyShareCents,
  type FixedCost,
  type HealthSourceStatus,
  type HealthWeek,
  type JobFailure,
  type LocalDate,
  type Result,
  type User,
} from '@thp/domain';
import type {
  AiCostSource,
  BusinessHealthRepository,
  ChannelCount,
  Clock,
  GrowthMetrics,
  HealthSourceError,
  IdGenerator,
  IncomeSource,
  JobQueue,
  MonthToDateBill,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import type { UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';

// Business health: each morning the worker reads what customers paid (Stripe), what the AI cost
// (Anthropic) and the Bunny bill so far, for this week and last week; the super admin page adds
// the founder's fixed monthly costs and shows sign-ups by how people found the website.

const startOf = (day: LocalDate) => instantIn(day, 0, 0, businessTimeZone);
/** Midnight UTC of a calendar day: Anthropic's cost report counts whole UTC days. */
const utcDay = (day: LocalDate) => new Date(`${day}T00:00:00Z`);

const statusOf = (
  answer: Result<unknown, HealthSourceError>,
  source: { readonly sample: boolean },
): HealthSourceStatus => (answer.ok ? (source.sample ? 'sample' : 'live') : answer.error);

interface RefreshDeps {
  readonly health: BusinessHealthRepository;
  readonly income: IncomeSource;
  readonly aiCost: AiCostSource;
  readonly hostingBill: MonthToDateBill;
  readonly clock: Clock;
}

/** Reads this week's and last week's numbers, once a day from 6:00 (or whenever asked). */
export class RefreshBusinessHealth {
  constructor(private readonly deps: RefreshDeps) {}

  async execute(input: { readonly force?: boolean } = {}): Promise<'not_due' | 'refreshed'> {
    const { deps } = this;
    const now = deps.clock.now();
    const due = healthRefreshIsDue(now, await deps.health.lastRefreshedAt());
    if (!due && input.force !== true) return 'not_due';

    const today = localDateIn(now, businessTimeZone);
    const thisWeek = healthWeekOf(now);
    const lastWeek = addDays(thisWeek, -7);
    const bill = await deps.hostingBill.monthToDateCents();
    if (bill.ok) await deps.health.saveBillReading({ day: today, monthCents: bill.value });
    const readings = await deps.health.billReadingsSince(addDays(lastWeek, -1));

    // Anthropic reports only finished UTC days: up to the start of today in UTC.
    const utcToday = utcDay(localDateIn(now, 'UTC'));
    let claudeStatus: HealthSourceStatus = 'starting';
    for (const week of [lastWeek, thisWeek]) {
      const sunday = addDays(week, 6);
      const lastDay = compareDates(sunday, today) < 0 ? sunday : today;
      const to = week === thisWeek ? now : startOf(addDays(week, 7));
      const weekEnd = utcDay(addDays(lastDay, 1));
      const claudeTo = weekEnd < utcToday ? weekEnd : utcToday;
      const [income, claude] = await Promise.all([
        deps.income.incomeBetween(startOf(week), to),
        // A week with no finished day yet (a Monday) has nothing to ask; it keeps last week's
        // status when that one failed, and otherwise starts counting tomorrow.
        claudeTo > utcDay(week)
          ? deps.aiCost.costCentsBetween(utcDay(week), claudeTo)
          : Promise.resolve(null),
      ]);
      if (claude !== null) claudeStatus = statusOf(claude, deps.aiCost);
      else if (claudeStatus === 'live' || claudeStatus === 'sample') claudeStatus = 'starting';
      const bunnyCents = bill.ok ? billCentsBetween(readings, week, lastDay) : null;
      const bunnyStatus = statusOf(bill, deps.hostingBill);
      await deps.health.saveWeek({
        week,
        income: income.ok ? income.value : null,
        claudeCents: claude?.ok === true ? claude.value : null,
        bunnyCents,
        sources: {
          income: statusOf(income, deps.income),
          claude: claudeStatus,
          bunny: bunnyStatus === 'live' && bunnyCents === null ? 'starting' : bunnyStatus,
        },
        updatedAt: now,
      });
    }
    return 'refreshed';
  }
}

/** The worker side of "Refresh now": reads the numbers even if they were read today. */
export class HealthRefreshHandler implements JobHandler {
  readonly kind = healthJobKind;
  private readonly refresh: RefreshBusinessHealth;

  constructor(deps: RefreshDeps) {
    this.refresh = new RefreshBusinessHealth(deps);
  }

  async handle(): Promise<Result<{ readonly status: 'refreshed' }, { readonly code: JobFailure }>> {
    await this.refresh.execute({ force: true });
    return ok({ status: 'refreshed' });
  }
}

/** "Refresh now" on the Business health page. */
export class RequestHealthRefresh {
  constructor(private readonly deps: { readonly jobs: Pick<JobQueue, 'enqueue'> }) {}

  async execute(input: { actor: User }): Promise<Result<true, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    await this.deps.jobs.enqueue({
      schoolId: input.actor.schoolId,
      ownerId: input.actor.id,
      kind: healthJobKind,
      payload: {},
    });
    return ok(true);
  }
}

/** A fixed monthly cost the founder adds, such as Render or Hostinger. */
export class SaveFixedCost {
  constructor(
    private readonly deps: {
      readonly health: BusinessHealthRepository;
      readonly ids: IdGenerator;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    actor: User;
    name: string;
    dollars: string;
  }): Promise<Result<FixedCost, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const checked = checkFixedCost(input);
    if (!checked.ok) return checked;
    const cost: FixedCost = {
      id: this.deps.ids.next(),
      ...checked.value,
      createdAt: this.deps.clock.now(),
    };
    await this.deps.health.saveFixedCost(cost);
    return ok(cost);
  }
}

export class RemoveFixedCost {
  constructor(private readonly deps: { readonly health: BusinessHealthRepository }) {}

  async execute(input: { actor: User; id: string }): Promise<Result<true, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    await this.deps.health.removeFixedCost(input.id);
    return ok(true);
  }
}

export interface BusinessHealthView {
  /** Newest first, each with what was left after every known cost. */
  readonly weeks: readonly {
    readonly week: HealthWeek;
    readonly profit: { readonly cents: number; readonly complete: boolean };
  }[];
  readonly fixedCosts: readonly FixedCost[];
  readonly fixedWeeklyCents: number;
  /** What the paying subscriptions bring in each month. */
  readonly monthlyRecurringCents: number;
  readonly payingSubscriptions: number;
  readonly signupsThisWeek: readonly ChannelCount[];
  readonly signupsLastFourWeeks: readonly ChannelCount[];
  readonly customers: readonly ChannelCount[];
  readonly lastRefreshedAt: Date | null;
}

const weeksShown = 6;

/** The Business health page. */
export class GetBusinessHealth {
  constructor(
    private readonly deps: {
      readonly health: BusinessHealthRepository;
      readonly growth: GrowthMetrics;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: { actor: User }): Promise<Result<BusinessHealthView, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const { health, growth, clock } = this.deps;
    const now = clock.now();
    const thisWeek = startOf(healthWeekOf(now));
    const fourWeeksAgo = startOf(addDays(healthWeekOf(now), -21));
    const [weeks, fixedCosts, subscriptions, thisWeekSignups, recentSignups, customers, last] =
      await Promise.all([
        health.recentWeeks(weeksShown),
        health.listFixedCosts(),
        growth.activeSubscriptions(),
        growth.signupsByChannel(thisWeek, now),
        growth.signupsByChannel(fourWeeksAgo, now),
        growth.customersByChannel(),
        health.lastRefreshedAt(),
      ]);
    const fixedWeeklyCents = weeklyShareCents(
      fixedCosts.reduce((sum, c) => sum + c.monthlyCents, 0),
    );
    return ok({
      weeks: weeks.map((week) => ({ week, profit: weekProfit(week, fixedWeeklyCents) })),
      fixedCosts,
      fixedWeeklyCents,
      monthlyRecurringCents: subscriptions.reduce(
        (sum, s) => sum + monthlyValueCents(s.planId, s.quantity),
        0,
      ),
      payingSubscriptions: subscriptions.length,
      signupsThisWeek: thisWeekSignups,
      signupsLastFourWeeks: recentSignups,
      customers,
      lastRefreshedAt: last,
    });
  }
}
