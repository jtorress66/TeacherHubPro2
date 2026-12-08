import {
  compareDates,
  err,
  ok,
  type ArrivalChannel,
  type BillReading,
  type FixedCost,
  type HealthWeek,
  type Income,
  type LocalDate,
  type PlanId,
  type Result,
} from '@thp/domain';
import type {
  AiCostSource,
  DraftError,
  HealthNotesWriter,
  BusinessHealthRepository,
  ChannelCount,
  GrowthMetrics,
  HealthSourceError,
  IncomeSource,
  MonthToDateBill,
} from '@thp/ports';

export class InMemoryBusinessHealthRepository implements BusinessHealthRepository {
  private readonly weeks = new Map<LocalDate, HealthWeek>();
  private readonly readings = new Map<LocalDate, BillReading>();
  private readonly costs = new Map<string, FixedCost>();
  private readonly sent = new Set<LocalDate>();

  saveWeek(week: HealthWeek) {
    this.weeks.set(week.week, week);
    return Promise.resolve();
  }

  recentWeeks(limit: number) {
    const weeks = [...this.weeks.values()].sort((a, b) => compareDates(b.week, a.week));
    return Promise.resolve(weeks.slice(0, limit));
  }

  lastRefreshedAt() {
    const times = [...this.weeks.values()].map((w) => w.updatedAt.getTime());
    return Promise.resolve(times.length === 0 ? null : new Date(Math.max(...times)));
  }

  saveBillReading(reading: BillReading) {
    this.readings.set(reading.day, reading);
    return Promise.resolve();
  }

  billReadingsSince(day: LocalDate) {
    return Promise.resolve(
      [...this.readings.values()]
        .filter((r) => compareDates(r.day, day) >= 0)
        .sort((a, b) => compareDates(a.day, b.day)),
    );
  }

  listFixedCosts() {
    return Promise.resolve(
      [...this.costs.values()].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()),
    );
  }

  saveFixedCost(cost: FixedCost) {
    this.costs.set(cost.id, cost);
    return Promise.resolve();
  }

  removeFixedCost(id: string) {
    this.costs.delete(id);
    return Promise.resolve();
  }

  lastSentReport() {
    const weeks = [...this.sent].sort(compareDates);
    return Promise.resolve(weeks.at(-1) ?? null);
  }

  claimReport(week: LocalDate) {
    if (this.sent.has(week)) return Promise.resolve(false);
    this.sent.add(week);
    return Promise.resolve(true);
  }
}

type Answer<T> = Result<T, HealthSourceError>;

/** Answers with what it is told, and keeps the periods it was asked about. */
export class FakeIncomeSource implements IncomeSource {
  readonly asked: { from: Date; to: Date }[] = [];
  constructor(
    private readonly answer: Answer<Income> = ok({ grossCents: 0, feeCents: 0, refundCents: 0 }),
    readonly sample = false,
  ) {}

  incomeBetween(from: Date, to: Date) {
    this.asked.push({ from, to });
    return Promise.resolve(this.answer);
  }
}

export class FakeAiCostSource implements AiCostSource {
  readonly asked: { from: Date; to: Date }[] = [];
  constructor(
    private readonly answer: Answer<number> = ok(0),
    readonly sample = false,
  ) {}

  costCentsBetween(from: Date, to: Date) {
    this.asked.push({ from, to });
    return Promise.resolve(this.answer);
  }
}

export class FakeMonthToDateBill implements MonthToDateBill {
  constructor(
    public answer: Answer<number> = err('not_connected'),
    readonly sample = false,
  ) {}

  monthToDateCents() {
    return Promise.resolve(this.answer);
  }
}

export class FakeGrowthMetrics implements GrowthMetrics {
  constructor(
    private readonly data: {
      readonly signups?: readonly { readonly at: Date; readonly channel: ArrivalChannel | null }[];
      readonly customers?: readonly ChannelCount[];
      readonly subscriptions?: readonly { readonly planId: PlanId; readonly quantity: number }[];
    } = {},
  ) {}

  signupsByChannel(from: Date, to: Date) {
    const counts = new Map<ArrivalChannel | null, number>();
    for (const signup of this.data.signups ?? []) {
      if (signup.at < from || signup.at >= to) continue;
      counts.set(signup.channel, (counts.get(signup.channel) ?? 0) + 1);
    }
    return Promise.resolve(
      [...counts].map(([channel, count]) => ({ channel, count })).sort((a, b) => b.count - a.count),
    );
  }

  customersByChannel() {
    return Promise.resolve(this.data.customers ?? []);
  }

  activeSubscriptions() {
    return Promise.resolve(this.data.subscriptions ?? []);
  }
}

/** Answers with the notes it is told (or fails), and keeps what it was asked. */
export class FakeHealthNotesWriter implements HealthNotesWriter {
  readonly requests: Parameters<HealthNotesWriter['write']>[0][] = [];
  constructor(
    private readonly answer: Result<readonly string[], DraftError> = ok([
      'Two teachers signed up from LinkedIn.',
    ]),
  ) {}

  write(request: Parameters<HealthNotesWriter['write']>[0]) {
    this.requests.push(request);
    return Promise.resolve(this.answer);
  }
}
