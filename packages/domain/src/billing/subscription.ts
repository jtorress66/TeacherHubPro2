import type { SchoolId, SubscriptionId, UserId } from '../shared/ids.ts';
import { err, ok, type Result } from '../shared/result.ts';
import {
  guardTransition,
  type InvalidTransition,
  type TransitionTable,
} from '../shared/state-machine.ts';
import { invalid, outOfRange, type ValidationError } from '../shared/validation.ts';
import { isAdminOf, type Role } from '../users/roles.ts';
import { isValidQuantity, planCatalog, trialDays, type PlanId } from './plan-catalog.ts';

export const subscriptionStatuses = [
  'trialing',
  'active',
  'past_due',
  'canceled',
  'expired',
] as const;

export type SubscriptionStatus = (typeof subscriptionStatuses)[number];

export type SubscriptionAction =
  'activate' | 'renew' | 'mark_past_due' | 'cancel' | 'expire_trial' | 'extend_trial' | 'end_trial';

export type SubscriptionError =
  | InvalidTransition<SubscriptionStatus, SubscriptionAction>
  | { readonly code: 'trial_not_over' }
  | { readonly code: 'trial_already_over' };

export interface Subscription {
  readonly id: SubscriptionId;
  readonly schoolId: SchoolId;
  readonly ownerId: UserId;
  readonly planId: PlanId;
  /** Seats: 1 for individual plans, the number of teachers for school and district plans. */
  readonly quantity: number;
  readonly status: SubscriptionStatus;
  readonly trialEndsAt: Date;
  readonly currentPeriodEnd: Date | null;
  /** The payment provider's subscription id, once checkout completes. */
  readonly externalId: string | null;
  /** AI uses spent during the free trial, out of `trialAiUses`. */
  readonly trialAiUsed: number;
}

export interface TrialInput {
  readonly id: SubscriptionId;
  readonly schoolId: SchoolId;
  readonly ownerId: UserId;
  readonly planId: PlanId;
  readonly quantity?: number;
  readonly now: Date;
}

const transitions: TransitionTable<SubscriptionStatus, SubscriptionAction> = {
  activate: ['trialing', 'past_due', 'canceled', 'expired'],
  renew: ['active', 'past_due'],
  mark_past_due: ['active'],
  cancel: ['trialing', 'active', 'past_due'],
  expire_trial: ['trialing'],
  extend_trial: ['trialing', 'expired'],
  end_trial: ['trialing'],
};

const dayMs = 24 * 60 * 60 * 1000;

export function startTrial(input: TrialInput): Result<Subscription, ValidationError> {
  const quantity = input.quantity ?? 1;
  if (!isValidQuantity(input.planId, quantity)) return invalid('quantity', 'out_of_range');
  return ok({
    id: input.id,
    schoolId: input.schoolId,
    ownerId: input.ownerId,
    planId: input.planId,
    quantity,
    status: 'trialing',
    trialEndsAt: new Date(input.now.getTime() + trialDays * dayMs),
    currentPeriodEnd: null,
    externalId: null,
    trialAiUsed: 0,
  });
}

export interface Payment {
  readonly currentPeriodEnd: Date;
  readonly externalId?: string;
  /** The plan and seats bought at checkout; the current ones are kept when omitted. */
  readonly planId?: PlanId;
  readonly quantity?: number;
}

export function activateSubscription(
  subscription: Subscription,
  payment: Payment,
): Result<Subscription, SubscriptionError | ValidationError> {
  const allowed = guardTransition(transitions, subscription.status, 'activate');
  if (!allowed.ok) return allowed;
  const planId = payment.planId ?? subscription.planId;
  const quantity = payment.quantity ?? subscription.quantity;
  if (!isValidQuantity(planId, quantity)) return invalid('quantity', 'out_of_range');
  return ok({
    ...subscription,
    planId,
    quantity,
    status: 'active',
    currentPeriodEnd: payment.currentPeriodEnd,
    externalId: payment.externalId ?? subscription.externalId,
  });
}

/** A paid period renewed: the subscription is active until the new period end. */
export function renewSubscription(
  subscription: Subscription,
  currentPeriodEnd: Date,
): Result<Subscription, SubscriptionError> {
  const allowed = guardTransition(transitions, subscription.status, 'renew');
  if (!allowed.ok) return allowed;
  return ok({ ...subscription, status: 'active', currentPeriodEnd });
}

export function markPastDue(subscription: Subscription): Result<Subscription, SubscriptionError> {
  const allowed = guardTransition(transitions, subscription.status, 'mark_past_due');
  if (!allowed.ok) return allowed;
  return ok({ ...subscription, status: 'past_due' });
}

export function cancelSubscription(
  subscription: Subscription,
): Result<Subscription, SubscriptionError> {
  const allowed = guardTransition(transitions, subscription.status, 'cancel');
  if (!allowed.ok) return allowed;
  return ok({ ...subscription, status: 'canceled' });
}

export function expireTrial(
  subscription: Subscription,
  now: Date,
): Result<Subscription, SubscriptionError> {
  const allowed = guardTransition(transitions, subscription.status, 'expire_trial');
  if (!allowed.ok) return allowed;
  if (now < subscription.trialEndsAt) return err({ code: 'trial_not_over' });
  return ok({ ...subscription, status: 'expired' });
}

/** More trial days, counted from the trial's end, or from `now` when it has already ended. */
export function extendTrial(
  subscription: Subscription,
  days: number,
  now: Date,
): Result<Subscription, SubscriptionError> {
  const allowed = guardTransition(transitions, subscription.status, 'extend_trial');
  if (!allowed.ok) return allowed;
  const from = Math.max(subscription.trialEndsAt.getTime(), now.getTime());
  return ok({ ...subscription, status: 'trialing', trialEndsAt: new Date(from + days * dayMs) });
}

/**
 * The owner ends a running trial at once (for example to check what a school sees afterwards);
 * more trial days undo it. A trial already over, or a paid plan, is left alone.
 */
export function endTrialNow(
  subscription: Subscription,
  now: Date,
): Result<Subscription, SubscriptionError> {
  const allowed = guardTransition(transitions, subscription.status, 'end_trial');
  if (!allowed.ok) return allowed;
  if (now >= subscription.trialEndsAt) return err({ code: 'trial_already_over' });
  return ok({ ...subscription, trialEndsAt: now });
}

/** AI uses a school gets during its free trial; a paid plan has no such limit. */
export const trialAiUses = 25;

/** A Prep Agent week makes a whole week at once, so it counts as this many uses. */
export const prepWeekTrialUses = 5;

/** One AI action, or a Prep Agent week, which drafts a whole week at once. */
export type AiUse = 'single' | 'prep_week';

/** What one AI use costs out of the trial allowance. */
export const trialUsesFor = (use: AiUse): number => (use === 'prep_week' ? prepWeekTrialUses : 1);

/** AI uses left in a running trial (0 once spent); null when not on a trial. */
export function trialAiLeft(subscription: Subscription): number | null {
  if (subscription.status !== 'trialing') return null;
  return Math.max(0, trialAiUses - subscription.trialAiUsed);
}

export const maxGrantedTrialDays = 90;

/**
 * Trial days the owner gives a school, for example an app reviewer or a pilot: whole days,
 * 1 to 90 at a time, with a fresh set of trial AI uses. A paying school is never touched.
 */
export function grantTrialDays(
  subscription: Subscription,
  days: number,
  now: Date,
): Result<Subscription, SubscriptionError | ValidationError> {
  if (!Number.isInteger(days) || days < 1 || days > maxGrantedTrialDays) {
    return outOfRange('days', { min: 1, max: maxGrantedTrialDays });
  }
  const extended = extendTrial(subscription, days, now);
  return extended.ok ? ok({ ...extended.value, trialAiUsed: 0 }) : extended;
}

/** Trials give access until they end; past-due keeps access while payment is retried. */
export function hasAccess(subscription: Subscription, now: Date): boolean {
  if (subscription.status === 'trialing') return now < subscription.trialEndsAt;
  return subscription.status === 'active' || subscription.status === 'past_due';
}

/** Whole days left in a trial, rounded up (0 once it has ended); null when not on a trial. */
export function trialDaysLeft(subscription: Subscription, now: Date): number | null {
  if (subscription.status !== 'trialing') return null;
  const left = subscription.trialEndsAt.getTime() - now.getTime();
  return Math.max(0, Math.ceil(left / dayMs));
}

/** How many teachers the subscription covers: one on individual plans, the bought seats otherwise. */
export function seatLimit(subscription: Subscription): number {
  return planCatalog[subscription.planId].unit === 'account' ? 1 : subscription.quantity;
}

/** Whoever pays for the subscription, or runs its school, may buy a plan and manage its billing. */
export const mayManageBilling = (
  actor: { readonly id: UserId; readonly role: Role; readonly schoolId: SchoolId },
  subscription: Subscription,
): boolean => subscription.ownerId === actor.id || isAdminOf(actor, subscription.schoolId);
