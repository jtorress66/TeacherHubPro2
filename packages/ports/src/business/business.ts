import type {
  BriefAction,
  BusinessBrief,
  LeadScore,
  LeadSource,
  LocalDate,
  SubscriptionStatus,
} from '@thp/domain';

/** What happened on the platform in a stretch of time. Sample ("Try it") schools are counted apart. */
export interface BusinessPeriod {
  readonly signups: number;
  readonly newSchools: number;
  readonly sampleSchools: number;
  readonly leads: number;
  readonly applications: number;
  readonly chats: number;
}

/** A new lead as the AI may see it: no name, email or phone. */
export interface BriefLead {
  readonly organization: string | null;
  readonly role: string;
  readonly interest: string;
  readonly score: LeadScore;
  readonly source: LeadSource;
}

/**
 * The platform's numbers for the morning brief: counts and business facts only, never anything
 * about students or a person's contact details.
 */
export interface BusinessSnapshot {
  readonly lastDay: BusinessPeriod;
  readonly lastWeek: BusinessPeriod;
  readonly totals: { readonly schools: number; readonly teachers: number };
  readonly subscriptions: Readonly<Record<SubscriptionStatus, number>>;
  /** Trials that end in the next 7 days. */
  readonly trialsEndingSoon: number;
  /** Schools, districts or companies that asked 3 or more days ago and nobody has answered. */
  readonly quotesWaiting: number;
  /** The last day's leads, newest first, at most 20. */
  readonly newLeads: readonly BriefLead[];
  /** What website visitors asked Chat with Ed in the last day, contact details removed, at most 20. */
  readonly chatQuestions: readonly string[];
  readonly blog: BriefBlog;
}

/** The blog's content plan at a glance. */
export interface BriefBlog {
  /** The assistant's drafts no one has approved yet. */
  readonly draftsWaiting: number;
  /** When the next approved post goes out, "YYYY-MM-DD HH:MM" in Puerto Rico time, or null. */
  readonly nextPostAt: string | null;
}

/** Reads the platform's numbers for the brief; only the business assistant's use cases call it. */
export interface BusinessMetrics {
  snapshot(now: Date): Promise<BusinessSnapshot>;
  /** Visitors' Chat with Ed questions since a time, newest first, contact details removed. */
  visitorQuestions(since: Date, limit: number): Promise<readonly string[]>;
}

/** The daily briefs, one per day. */
export interface BusinessBriefRepository {
  findByDay(day: LocalDate): Promise<BusinessBrief | null>;
  /** Newest first. */
  listRecent(limit: number): Promise<readonly BusinessBrief[]>;
  /** Asks for the day's brief unless it already exists (in any state but failed). */
  request(day: LocalDate, now: Date): Promise<'requested' | 'exists'>;
  /**
   * Takes the day's brief to write it, atomically, so two workers never both write it: creates
   * it, or takes one that is requested, failed, or stuck writing for too long. False otherwise.
   */
  claim(day: LocalDate, now: Date): Promise<boolean>;
  finish(
    day: LocalDate,
    brief: {
      readonly summary: string;
      readonly actions: readonly BriefAction[];
      readonly costMicros: number;
    },
    now: Date,
  ): Promise<void>;
  fail(day: LocalDate, costMicros: number, now: Date): Promise<void>;
}

/** What the business assistant's AI calls cost, for its monthly cap. */
export interface AiSpendLedger {
  record(entry: {
    readonly month: string;
    readonly feature: string;
    readonly costMicros: number;
    readonly at: Date;
  }): Promise<void>;
  /** Millionths of a dollar spent in a month (`YYYY-MM`), all features together. */
  spentInMonth(month: string): Promise<number>;
}

/** Adds up what the AI calls of one task cost, so the task can record it. */
export interface AiCostMeter {
  /** Starts counting from zero. */
  start(): void;
  /** Millionths of a dollar since `start`. */
  spentMicros(): number;
}
