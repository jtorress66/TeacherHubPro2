import { instantIn, localDateIn, type LocalDate } from '../shared/local-date.ts';

// The business assistant: a daily brief for the people who run TeacherHubPro, written by AI from
// the platform's own numbers. It suggests; the owner decides. It never reads student data.

/** The owner's clock: briefs are dated, and the budget's month counted, in this zone. */
export const businessTimeZone = 'America/Puerto_Rico';

/** The brief is written each day from this hour, by the owner's clock. */
export const briefHour = 7;

/** A brief still "writing" after this long was cut off (the worker restarted); it may run again. */
export const briefWritingTimeoutMs = 15 * 60 * 1000;

export const briefStatuses = ['requested', 'writing', 'ready', 'failed'] as const;
export type BriefStatus = (typeof briefStatuses)[number];

/** Where a suggested action is done, as a super admin page. */
export const briefTargets = ['leads', 'schools', 'users', 'blog', 'seo'] as const;
export type BriefTarget = (typeof briefTargets)[number];

export interface BriefAction {
  readonly title: string;
  readonly why: string;
  readonly target: BriefTarget;
}

export const minBriefActions = 1;
export const maxBriefActions = 5;
export const maxBriefSummaryLength = 1200;
export const maxBriefActionLength = 200;

/** One day's brief. */
export interface BusinessBrief {
  readonly day: LocalDate;
  readonly status: BriefStatus;
  /** Plain sentences; empty until ready. */
  readonly summary: string;
  readonly actions: readonly BriefAction[];
  /** What the AI cost, in millionths of a US dollar. */
  readonly costMicros: number;
  readonly updatedAt: Date;
}

export const briefDay = (now: Date, timeZone: string = businessTimeZone): LocalDate =>
  localDateIn(now, timeZone);

/** True from `briefHour` o'clock on the brief's day, by the owner's clock. */
export function briefIsDue(now: Date, timeZone: string = businessTimeZone): boolean {
  const from = instantIn(briefDay(now, timeZone), briefHour, 0, timeZone);
  return now.getTime() >= from.getTime();
}

export const writingIsStale = (updatedAt: Date, now: Date): boolean =>
  now.getTime() - updatedAt.getTime() > briefWritingTimeoutMs;

/** `YYYY-MM`, by the owner's clock. */
export const monthOf = (now: Date, timeZone: string = businessTimeZone): string =>
  localDateIn(now, timeZone).slice(0, 7);

const maxQuestionLength = 200;
const emails = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu;
// A phone number: an optional +country code, then at least 7 digits in groups split by spaces,
// dots, dashes or brackets. Prices, grades and years are too short to match.
const phones = /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/gu;

/** A visitor's message with email addresses and phone numbers removed, at most 200 characters. */
export const redactContact = (text: string): string =>
  text.replace(emails, '[email]').replace(phones, '[phone]').trim().slice(0, maxQuestionLength);

/** US dollars per million tokens; also millionths of a dollar per token. */
export interface AiPrice {
  readonly input: number;
  readonly output: number;
  readonly cacheWrite: number;
  readonly cacheRead: number;
}

/**
 * Prices of the models the app uses, from platform.claude.com/docs/en/about-claude/pricing
 * (checked 2026-12-03; 5-minute cache writes). Update them when the price list changes.
 */
export const aiPrices = {
  'claude-sonnet-5-5': { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
} as const satisfies Record<string, AiPrice>;

export interface AiTokens {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cacheReadTokens: number;
  readonly cacheWriteTokens: number;
}

/** What a call cost, in millionths of a US dollar (rounded up, so the budget never runs over). */
export const costMicros = (tokens: AiTokens, price: AiPrice): number =>
  Math.ceil(
    tokens.inputTokens * price.input +
      tokens.outputTokens * price.output +
      tokens.cacheWriteTokens * price.cacheWrite +
      tokens.cacheReadTokens * price.cacheRead,
  );

/** The business assistant's monthly AI budget unless BUSINESS_AI_MONTHLY_CAP_CENTS says otherwise: $25. */
export const defaultBusinessCapCents = 2500;

/** The monthly cap from its setting: whole cents, 0 to switch the assistant's AI off. */
export function businessCapCents(setting: string | undefined): number {
  const text = setting?.trim() ?? '';
  if (!/^\d+$/u.test(text)) return defaultBusinessCapCents;
  return Number(text);
}

/** What is left of a monthly cap in cents, in millionths of a dollar; never below zero. */
export const budgetLeftMicros = (spentMicros: number, capCents: number): number =>
  Math.max(0, capCents * 10_000 - spentMicros);
