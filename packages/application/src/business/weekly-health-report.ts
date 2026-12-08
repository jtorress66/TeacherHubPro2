import {
  addDays,
  businessTimeZone,
  instantIn,
  weekProfit,
  weeklyReportDue,
  weeklyShareCents,
  monthlyValueCents,
  type Email,
  type LocalDate,
} from '@thp/domain';
import type {
  AiCostMeter,
  BusinessHealthRepository,
  GrowthMetrics,
  HealthNotesWriter,
  Mailer,
  MailTemplates,
  UserDirectory,
  WeeklyHealthReport,
} from '@thp/ports';
import { budgetLeft, recordSpend, type BudgetDeps } from './budget.ts';

/** Enough left in the month for the notes (about 2 cents); below it the email goes without them. */
const minimumLeftMicros = 30_000;

const startOf = (day: LocalDate) => instantIn(day, 0, 0, businessTimeZone);

export type WeeklyHealthRun = 'not_due' | 'no_address' | 'sent';

/**
 * Monday's email to the owner: last week's money (what customers paid, the Claude and Bunny
 * bills, fixed costs and what was left), the monthly recurring income, sign-ups by channel, and
 * 2 or 3 short AI notes on those totals. Sent once a week from 7:00 Puerto Rico time, after the
 * 6:00 read; without notes when the AI fails or the month's budget is used up.
 */
export class SendWeeklyHealthReport {
  constructor(
    private readonly deps: BudgetDeps & {
      readonly health: BusinessHealthRepository;
      readonly growth: GrowthMetrics;
      readonly notesWriter: HealthNotesWriter;
      readonly meter: AiCostMeter;
      readonly userDirectory: Pick<UserDirectory, 'listByRole'>;
      readonly mailer: Mailer;
      readonly mailTemplates: MailTemplates;
      readonly appUrl: string;
      /** The owner's address (the morning brief's); null sends nothing. */
      readonly briefTo: string | null;
    },
  ) {}

  async execute(): Promise<WeeklyHealthRun> {
    const { deps } = this;
    const now = deps.clock.now();
    const week = weeklyReportDue(now, await deps.health.lastSentReport());
    if (week === null) return 'not_due';
    const to = deps.briefTo?.trim().toLowerCase() ?? '';
    if (to === '') return 'no_address';
    if (!(await deps.health.claimReport(week, now))) return 'not_due';

    const report = await this.reportFor(week);
    const supers = await deps.userDirectory.listByRole('super_admin');
    const owner = supers.find((person) => person.email.toLowerCase() === to);
    const language = owner?.language ?? supers[0]?.language ?? 'en';
    let notes: readonly string[] = [];
    if ((await budgetLeft(deps)) >= minimumLeftMicros) {
      deps.meter.start();
      const written = await deps.notesWriter.write({ language, report });
      await recordSpend(deps, 'health', deps.meter.spentMicros());
      if (written.ok) notes = written.value;
    }
    await deps.mailer.send({
      to: to as Email,
      ...deps.mailTemplates.weeklyHealth({
        language,
        report,
        notes,
        url: `${deps.appUrl}/${language}/app/super-admin/health`,
      }),
    });
    return 'sent';
  }

  private async reportFor(week: LocalDate): Promise<WeeklyHealthReport> {
    const { health, growth } = this.deps;
    const [weeks, fixedCosts, subscriptions, signups, customers] = await Promise.all([
      health.recentWeeks(8),
      health.listFixedCosts(),
      growth.activeSubscriptions(),
      growth.signupsByChannel(startOf(week), startOf(addDays(week, 7))),
      growth.customersByChannel(),
    ]);
    const fixedWeeklyCents = weeklyShareCents(
      fixedCosts.reduce((sum, cost) => sum + cost.monthlyCents, 0),
    );
    const numbers = weeks.find((w) => w.week === week) ?? null;
    const before = weeks.find((w) => w.week === addDays(week, -7)) ?? null;
    const profit =
      numbers === null
        ? { cents: -fixedWeeklyCents, complete: false }
        : weekProfit(numbers, fixedWeeklyCents);
    return {
      week,
      numbers,
      fixedWeeklyCents,
      leftOverCents: profit.cents,
      complete: profit.complete,
      weekBefore:
        before === null
          ? null
          : { numbers: before, leftOverCents: weekProfit(before, fixedWeeklyCents).cents },
      monthlyRecurringCents: subscriptions.reduce(
        (sum, s) => sum + monthlyValueCents(s.planId, s.quantity),
        0,
      ),
      payingSubscriptions: subscriptions.length,
      signups,
      customers,
    };
  }
}
