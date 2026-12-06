import type { SubscriptionStatus } from '../billing/subscription.ts';
import type { Lead } from './lead.ts';

/**
 * The automatic emails to leads and new accounts, in the order they go out. The owner approved
 * their text; they reply to what the person did (a thank-you, a welcome) or check in on them.
 */
export const followUpKinds = [
  'lead_thanks',
  'lead_follow_up',
  'welcome',
  'trial_check_in',
  'after_trial',
] as const;

export type FollowUpKind = (typeof followUpKinds)[number];

/** The check-ins carry an unsubscribe link; the thank-you and the welcome answer what the person did. */
const checkIns: readonly FollowUpKind[] = ['lead_follow_up', 'trial_check_in', 'after_trial'];

export const followUpHasUnsubscribe = (kind: FollowUpKind): boolean => checkIns.includes(kind);

export interface SentFollowUp {
  readonly kind: FollowUpKind;
  readonly sentAt: Date;
}

export interface FollowUpFacts {
  readonly lead: Pick<Lead, 'source' | 'status' | 'createdAt'>;
  /** The account with the lead's email, if any: its trial and whether it is paid. */
  readonly account: {
    readonly status: SubscriptionStatus;
    readonly trialEndsAt: Date;
  } | null;
  readonly sent: readonly SentFollowUp[];
  /** The address asked for no more check-ins. */
  readonly optedOut: boolean;
  readonly now: Date;
}

const dayMs = 24 * 60 * 60 * 1000;
const paid: readonly SubscriptionStatus[] = ['active', 'past_due'];

interface Rule {
  readonly kind: FollowUpKind;
  readonly due: (facts: FollowUpFacts, days: (from: Date) => number) => boolean;
}

const has = (facts: FollowUpFacts, kind: FollowUpKind) => facts.sent.some((s) => s.kind === kind);

/** A website lead: thanked within 2 days, followed up from day 4 to day 8 while they have no account. */
const leadRules: readonly Rule[] = [
  { kind: 'lead_thanks', due: (f, days) => days(f.lead.createdAt) < 2 },
  {
    kind: 'lead_follow_up',
    due: (f, days) => days(f.lead.createdAt) >= 4 && days(f.lead.createdAt) < 8,
  },
];

/** A new account: welcomed and checked in on (day 2) while the trial runs; asked 2 to 7 days after. */
const accountRules: readonly Rule[] = [
  {
    kind: 'welcome',
    due: (f) => f.account?.status === 'trialing' && f.now < f.account.trialEndsAt,
  },
  {
    kind: 'trial_check_in',
    due: (f, days) =>
      has(f, 'welcome') &&
      days(f.lead.createdAt) >= 2 &&
      f.account?.status === 'trialing' &&
      f.now < f.account.trialEndsAt,
  },
  {
    kind: 'after_trial',
    due: (f, days) =>
      f.account !== null &&
      !paid.includes(f.account.status) &&
      days(f.account.trialEndsAt) >= 2 &&
      days(f.account.trialEndsAt) < 7,
  },
];

/**
 * The email a lead should get now, if any. At most one a day; nothing once the team closes the
 * lead; no check-ins after an unsubscribe. A website lead who makes an account moves to the
 * account's emails, which go to their sign-up lead.
 */
export function followUpDue(facts: FollowUpFacts): FollowUpKind | null {
  if (facts.lead.status === 'closed') return null;
  const last = Math.max(0, ...facts.sent.map((s) => s.sentAt.getTime()));
  if (facts.now.getTime() - last < dayMs) return null;
  const signup = facts.lead.source === 'signup';
  if (signup ? facts.account === null : facts.account !== null) return null;
  const days = (from: Date) => (facts.now.getTime() - from.getTime()) / dayMs;
  const rule = (signup ? accountRules : leadRules).find(
    (r) =>
      !has(facts, r.kind) &&
      !(facts.optedOut && followUpHasUnsubscribe(r.kind)) &&
      r.due(facts, days),
  );
  return rule?.kind ?? null;
}
