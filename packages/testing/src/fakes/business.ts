import {
  writingIsStale,
  type BriefAction,
  type BusinessBrief,
  type LocalDate,
  type SubscriptionStatus,
} from '@thp/domain';
import type {
  AiSpendLedger,
  BusinessBriefRepository,
  BusinessMetrics,
  BusinessPeriod,
  BusinessSnapshot,
} from '@thp/ports';

export class InMemoryBusinessBriefRepository implements BusinessBriefRepository {
  private readonly briefs = new Map<LocalDate, BusinessBrief>();

  findByDay(day: LocalDate) {
    return Promise.resolve(this.briefs.get(day) ?? null);
  }

  listRecent(limit: number) {
    return Promise.resolve(
      [...this.briefs.values()].sort((a, b) => b.day.localeCompare(a.day)).slice(0, limit),
    );
  }

  request(day: LocalDate, now: Date): Promise<'requested' | 'exists'> {
    const current = this.briefs.get(day);
    if (current !== undefined && current.status !== 'failed') return Promise.resolve('exists');
    this.briefs.set(day, {
      day,
      status: 'requested',
      summary: '',
      actions: [],
      costMicros: current?.costMicros ?? 0,
      updatedAt: now,
    });
    return Promise.resolve('requested');
  }

  claim(day: LocalDate, now: Date) {
    const current = this.briefs.get(day);
    const free =
      current === undefined ||
      current.status === 'requested' ||
      current.status === 'failed' ||
      (current.status === 'writing' && writingIsStale(current.updatedAt, now));
    if (!free) return Promise.resolve(false);
    this.briefs.set(day, {
      day,
      status: 'writing',
      summary: '',
      actions: [],
      costMicros: current?.costMicros ?? 0,
      updatedAt: now,
    });
    return Promise.resolve(true);
  }

  finish(
    day: LocalDate,
    brief: { summary: string; actions: readonly BriefAction[]; costMicros: number },
    now: Date,
  ) {
    this.briefs.set(day, { day, status: 'ready', ...brief, updatedAt: now });
    return Promise.resolve();
  }

  fail(day: LocalDate, costMicros: number, now: Date) {
    this.briefs.set(day, {
      day,
      status: 'failed',
      summary: '',
      actions: [],
      costMicros,
      updatedAt: now,
    });
    return Promise.resolve();
  }
}

export class InMemoryAiSpendLedger implements AiSpendLedger {
  readonly entries: { month: string; feature: string; costMicros: number; at: Date }[] = [];

  record(entry: { month: string; feature: string; costMicros: number; at: Date }) {
    this.entries.push(entry);
    return Promise.resolve();
  }

  spentInMonth(month: string) {
    return Promise.resolve(
      this.entries.filter((e) => e.month === month).reduce((sum, e) => sum + e.costMicros, 0),
    );
  }
}

const quietPeriod: BusinessPeriod = {
  signups: 0,
  newSchools: 0,
  sampleSchools: 0,
  leads: 0,
  applications: 0,
  chats: 0,
};

const noSubscriptions: Record<SubscriptionStatus, number> = {
  trialing: 0,
  active: 0,
  past_due: 0,
  canceled: 0,
  expired: 0,
};

/** A snapshot with nothing happening, with any fields replaced. */
export const aBusinessSnapshot = (overrides: Partial<BusinessSnapshot> = {}): BusinessSnapshot => ({
  lastDay: quietPeriod,
  lastWeek: quietPeriod,
  totals: { schools: 0, teachers: 0 },
  subscriptions: noSubscriptions,
  trialsEndingSoon: 0,
  quotesWaiting: 0,
  newLeads: [],
  chatQuestions: [],
  blog: { draftsWaiting: 0, nextPostAt: null },
  ...overrides,
});

/** Hands out a fixed snapshot and fixed visitor questions, and remembers when it was asked. */
export class FixedBusinessMetrics implements BusinessMetrics {
  readonly asked: Date[] = [];
  constructor(
    public current: BusinessSnapshot = aBusinessSnapshot(),
    public questions: readonly string[] = [],
  ) {}

  snapshot(now: Date) {
    this.asked.push(now);
    return Promise.resolve(this.current);
  }

  visitorQuestions(_since: Date, limit: number) {
    return Promise.resolve(this.questions.slice(0, limit));
  }
}
