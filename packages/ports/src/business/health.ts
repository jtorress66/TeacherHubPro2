import type {
  ArrivalChannel,
  BillReading,
  FixedCost,
  HealthWeek,
  Income,
  LocalDate,
  PlanId,
  Result,
} from '@thp/domain';

/** Why a source gave no number: no key yet, or the service did not answer. */
export type HealthSourceError = 'not_connected' | 'unavailable';

/** A source of real numbers, or a made-up sample during development (shown as such). */
interface HealthSource {
  readonly sample: boolean;
}

/** What customers paid between two instants, with the payment fees and refunds (Stripe). */
export interface IncomeSource extends HealthSource {
  incomeBetween(from: Date, to: Date): Promise<Result<Income, HealthSourceError>>;
}

/** What the AI cost between two instants, in cents (Anthropic's cost report). */
export interface AiCostSource extends HealthSource {
  costCentsBetween(from: Date, to: Date): Promise<Result<number, HealthSourceError>>;
}

/** A bill that only tells "this month so far", in cents (Bunny). */
export interface MonthToDateBill extends HealthSource {
  monthToDateCents(): Promise<Result<number, HealthSourceError>>;
}

/** The weeks' numbers, the bill readings and the founder's fixed costs. */
export interface BusinessHealthRepository {
  saveWeek(week: HealthWeek): Promise<void>;
  /** Newest first. */
  recentWeeks(limit: number): Promise<readonly HealthWeek[]>;
  /** When the numbers were last read, or null if never. */
  lastRefreshedAt(): Promise<Date | null>;
  saveBillReading(reading: BillReading): Promise<void>;
  billReadingsSince(day: LocalDate): Promise<readonly BillReading[]>;
  listFixedCosts(): Promise<readonly FixedCost[]>;
  saveFixedCost(cost: FixedCost): Promise<void>;
  removeFixedCost(id: string): Promise<void>;
}

/** How many came through each channel; null is "not known" (before channels were kept). */
export interface ChannelCount {
  readonly channel: ArrivalChannel | null;
  readonly count: number;
}

/** Sign-ups and paying customers, by how they first found the website. */
export interface GrowthMetrics {
  signupsByChannel(from: Date, to: Date): Promise<readonly ChannelCount[]>;
  /** Teachers who signed up and whose school now pays, by their sign-up's channel. */
  customersByChannel(): Promise<readonly ChannelCount[]>;
  /** The plan and seats of every paying subscription. */
  activeSubscriptions(): Promise<readonly { readonly planId: PlanId; readonly quantity: number }[]>;
}
