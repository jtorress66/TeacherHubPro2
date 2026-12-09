import { describe, expect, it } from 'vitest';
import { type SchoolId, type SubscriptionId, type UserId } from '../shared/ids.ts';
import { errorOf, valueOf } from '../test-support.ts';
import {
  chargePerBillingPeriodCents,
  isValidQuantity,
  planCatalog,
  planIds,
  trialDays,
} from './plan-catalog.ts';
import {
  activateSubscription,
  cancelSubscription,
  expireTrial,
  extendTrial,
  endTrialNow,
  prepWeekTrialUses,
  trialAiLeft,
  trialAiUses,
  grantTrialDays,
  hasAccess,
  markPastDue,
  maxGrantedTrialDays,
  renewSubscription,
  seatLimit,
  startTrial,
  trialDaysLeft,
  type Subscription,
} from './subscription.ts';

const now = new Date('2026-09-01T12:00:00Z');
const day = 24 * 60 * 60 * 1000;
const periodEnd = new Date('2026-10-01T12:00:00Z');
const base = {
  id: 'sub-1' as SubscriptionId,
  schoolId: 'school-1' as SchoolId,
  ownerId: 'user-1' as UserId,
  planId: 'individual_monthly' as const,
  now,
};

const trialing = (): Subscription => valueOf(startTrial(base));
const active = (): Subscription =>
  valueOf(
    activateSubscription(trialing(), { currentPeriodEnd: periodEnd, externalId: 'stripe_sub_1' }),
  );

describe('plan catalog', () => {
  it('the prices match the original app', () => {
    expect(planIds).toEqual(['individual_monthly', 'individual_yearly', 'school', 'district']);
    expect(planCatalog.individual_monthly).toMatchObject({
      priceCents: 999,
      pricePer: 'month',
      billedEvery: 'month',
      unit: 'account',
    });
    expect(planCatalog.individual_yearly).toMatchObject({
      priceCents: 7900,
      pricePer: 'year',
      billedEvery: 'year',
      unit: 'account',
    });
    expect(planCatalog.school).toMatchObject({
      priceCents: 600,
      pricePer: 'month',
      billedEvery: 'year',
      unit: 'teacher',
    });
    expect(planCatalog.district).toMatchObject({
      priceCents: 400,
      pricePer: 'month',
      billedEvery: 'year',
      unit: 'teacher',
    });
  });

  it('offers a 7-day free trial', () => {
    expect(trialDays).toBe(7);
  });

  it('charges school and district plans per teacher for a year', () => {
    expect(chargePerBillingPeriodCents('individual_monthly', 1)).toBe(999);
    expect(chargePerBillingPeriodCents('individual_yearly', 1)).toBe(7900);
    expect(chargePerBillingPeriodCents('school', 10)).toBe(72000);
    expect(chargePerBillingPeriodCents('district', 100)).toBe(480000);
  });
});

describe('startTrial', () => {
  it('a trial lasts 7 days', () => {
    expect(trialing()).toEqual({
      id: base.id,
      schoolId: base.schoolId,
      ownerId: base.ownerId,
      planId: 'individual_monthly',
      quantity: 1,
      status: 'trialing',
      trialEndsAt: new Date(now.getTime() + 7 * day),
      currentPeriodEnd: null,
      externalId: null,
      trialAiUsed: 0,
    });
  });

  it('individual plans have one seat; school plans need at least one whole teacher', () => {
    expect(errorOf(startTrial({ ...base, quantity: 2 }))).toEqual({
      field: 'quantity',
      code: 'out_of_range',
    });
    expect(valueOf(startTrial({ ...base, planId: 'school', quantity: 25 })).quantity).toBe(25);
    for (const quantity of [0, 1.5]) {
      expect(errorOf(startTrial({ ...base, planId: 'district', quantity }))).toEqual({
        field: 'quantity',
        code: 'out_of_range',
      });
    }
  });
});

describe('subscription state machine', () => {
  it('trialing → active', () => {
    expect(active()).toMatchObject({
      status: 'active',
      currentPeriodEnd: periodEnd,
      externalId: 'stripe_sub_1',
    });
  });

  it('active → past_due → active keeps the existing external id when none is given', () => {
    const pastDue = valueOf(markPastDue(active()));
    expect(pastDue.status).toBe('past_due');

    const renewed = valueOf(activateSubscription(pastDue, { currentPeriodEnd: periodEnd }));
    expect(renewed).toMatchObject({ status: 'active', externalId: 'stripe_sub_1' });
  });

  it('can be canceled while trialing, active or past due', () => {
    expect(valueOf(cancelSubscription(trialing())).status).toBe('canceled');
    expect(valueOf(cancelSubscription(active())).status).toBe('canceled');
    expect(valueOf(cancelSubscription(valueOf(markPastDue(active())))).status).toBe('canceled');
  });

  it('a trial expires only once its 7 days are over', () => {
    expect(errorOf(expireTrial(trialing(), new Date(now.getTime() + 6 * day)))).toEqual({
      code: 'trial_not_over',
    });
    expect(valueOf(expireTrial(trialing(), new Date(now.getTime() + 7 * day))).status).toBe(
      'expired',
    );
  });

  it('a canceled plan or an expired trial can be bought again, with the new payment', () => {
    const canceled = valueOf(cancelSubscription(active()));
    const expired = valueOf(expireTrial(trialing(), new Date(now.getTime() + 8 * day)));
    const again = {
      currentPeriodEnd: periodEnd,
      externalId: 'stripe_sub_2',
      planId: 'school' as const,
      quantity: 12,
    };

    expect(valueOf(activateSubscription(canceled, again))).toMatchObject({
      status: 'active',
      externalId: 'stripe_sub_2',
      planId: 'school',
      quantity: 12,
    });
    expect(valueOf(activateSubscription(expired, again)).status).toBe('active');
  });

  it('forbidden transitions return an error', () => {
    const canceled = valueOf(cancelSubscription(active()));
    const expired = valueOf(expireTrial(trialing(), new Date(now.getTime() + 8 * day)));

    expect(errorOf(renewSubscription(canceled, periodEnd))).toEqual({
      code: 'invalid_transition',
      from: 'canceled',
      action: 'renew',
    });
    expect(errorOf(markPastDue(trialing()))).toEqual({
      code: 'invalid_transition',
      from: 'trialing',
      action: 'mark_past_due',
    });
    expect(errorOf(cancelSubscription(expired))).toEqual({
      code: 'invalid_transition',
      from: 'expired',
      action: 'cancel',
    });
    expect(errorOf(expireTrial(active(), now))).toEqual({
      code: 'invalid_transition',
      from: 'active',
      action: 'expire_trial',
    });
    expect(errorOf(activateSubscription(active(), { currentPeriodEnd: periodEnd }))).toEqual({
      code: 'invalid_transition',
      from: 'active',
      action: 'activate',
    });
  });
});

describe('hasAccess', () => {
  it('access ends when the trial expires', () => {
    expect(hasAccess(trialing(), new Date(now.getTime() + 6 * day))).toBe(true);
    expect(hasAccess(trialing(), new Date(now.getTime() + 7 * day))).toBe(false);
  });

  it('active and past-due subscriptions keep access; canceled and expired do not', () => {
    expect(hasAccess(active(), now)).toBe(true);
    expect(hasAccess(valueOf(markPastDue(active())), now)).toBe(true);
    expect(hasAccess(valueOf(cancelSubscription(active())), now)).toBe(false);
    expect(
      hasAccess(valueOf(expireTrial(trialing(), new Date(now.getTime() + 8 * day))), now),
    ).toBe(false);
  });
});

describe('minimum seats (as in the original app)', () => {
  it('the School plan needs at least 10 teachers and the District plan at least 100', () => {
    expect(planCatalog.school.minimumSeats).toBe(10);
    expect(planCatalog.district.minimumSeats).toBe(100);
    expect(planCatalog.individual_monthly.minimumSeats).toBe(1);

    expect(errorOf(startTrial({ ...base, planId: 'school', quantity: 9 }))).toEqual({
      field: 'quantity',
      code: 'out_of_range',
    });
    expect(valueOf(startTrial({ ...base, planId: 'school', quantity: 10 })).quantity).toBe(10);
    expect(errorOf(startTrial({ ...base, planId: 'district', quantity: 99 }))).toEqual({
      field: 'quantity',
      code: 'out_of_range',
    });
    expect(valueOf(startTrial({ ...base, planId: 'district', quantity: 100 })).quantity).toBe(100);
  });

  it('checks a quantity for a plan', () => {
    expect(isValidQuantity('individual_yearly', 1)).toBe(true);
    expect(isValidQuantity('individual_yearly', 2)).toBe(false);
    expect(isValidQuantity('school', 12)).toBe(true);
    expect(isValidQuantity('school', 12.5)).toBe(false);
  });
});

describe('activating with the purchased plan', () => {
  it('switches the trial to the plan and seats that were bought', () => {
    const paid = valueOf(
      activateSubscription(trialing(), {
        currentPeriodEnd: periodEnd,
        externalId: 'sub_1',
        planId: 'school',
        quantity: 12,
      }),
    );

    expect(paid).toMatchObject({ status: 'active', planId: 'school', quantity: 12 });
  });

  it('rejects seats below the plan minimum', () => {
    expect(
      errorOf(
        activateSubscription(trialing(), {
          currentPeriodEnd: periodEnd,
          planId: 'district',
          quantity: 5,
        }),
      ),
    ).toEqual({ field: 'quantity', code: 'out_of_range' });
  });
});

describe('trialDaysLeft', () => {
  it('counts whole days left in a trial, rounding up', () => {
    expect(trialDaysLeft(trialing(), now)).toBe(7);
    expect(trialDaysLeft(trialing(), new Date(now.getTime() + 6.5 * day))).toBe(1);
    expect(trialDaysLeft(trialing(), new Date(now.getTime() + 9 * day))).toBe(0);
  });

  it('is null when the subscription is not a trial', () => {
    expect(trialDaysLeft(active(), now)).toBeNull();
  });
});

describe('seatLimit', () => {
  it('is one teacher on individual plans and the bought seats on School and District plans', () => {
    expect(seatLimit(trialing())).toBe(1);
    expect(seatLimit(valueOf(startTrial({ ...base, planId: 'school', quantity: 14 })))).toBe(14);
  });
});

describe('renewSubscription', () => {
  it('moves the period end forward for an active or past-due subscription', () => {
    const next = new Date('2026-11-01T12:00:00Z');
    expect(valueOf(renewSubscription(active(), next))).toMatchObject({
      status: 'active',
      currentPeriodEnd: next,
    });
    expect(valueOf(renewSubscription(valueOf(markPastDue(active())), next)).status).toBe('active');
  });

  it('cannot renew a trial or a canceled subscription', () => {
    expect(errorOf(renewSubscription(trialing(), periodEnd))).toEqual({
      code: 'invalid_transition',
      from: 'trialing',
      action: 'renew',
    });
  });
});

describe('extendTrial', () => {
  it('adds days to the end of a running trial', () => {
    const trial = valueOf(startTrial({ ...base, now }));

    expect(valueOf(extendTrial(trial, 30, now)).trialEndsAt).toEqual(
      new Date(trial.trialEndsAt.getTime() + 30 * day),
    );
  });

  it('opens an ended trial again, counting from now', () => {
    const later = new Date(now.getTime() + 20 * day);
    const ended = valueOf(expireTrial(valueOf(startTrial({ ...base, now })), later));

    expect(valueOf(extendTrial(ended, 30, later))).toMatchObject({
      status: 'trialing',
      trialEndsAt: new Date(later.getTime() + 30 * day),
    });
  });

  it('does not touch a paid subscription', () => {
    const paid = valueOf(
      activateSubscription(valueOf(startTrial({ ...base, now })), { currentPeriodEnd: periodEnd }),
    );

    expect(errorOf(extendTrial(paid, 30, now))).toMatchObject({ code: 'invalid_transition' });
  });
});

describe('grantTrialDays', () => {
  it('gives an ended trial the days asked for, from now', () => {
    const later = new Date(now.getTime() + 20 * day);
    const trial = valueOf(startTrial({ ...base, now }));

    expect(valueOf(grantTrialDays(trial, 30, later))).toMatchObject({
      status: 'trialing',
      trialEndsAt: new Date(later.getTime() + 30 * day),
    });
  });

  it('gives between 1 and 90 whole days', () => {
    const trial = trialing();

    expect(valueOf(grantTrialDays(trial, maxGrantedTrialDays, now)).trialEndsAt).toEqual(
      new Date(trial.trialEndsAt.getTime() + 90 * day),
    );
    for (const days of [0, -5, 91, 2.5]) {
      expect(errorOf(grantTrialDays(trial, days, now))).toEqual({
        field: 'days',
        code: 'out_of_range',
        range: { min: 1, max: 90 },
      });
    }
  });

  it('does not touch a paid subscription', () => {
    expect(errorOf(grantTrialDays(active(), 30, now))).toMatchObject({
      code: 'invalid_transition',
    });
  });
});

describe('endTrialNow', () => {
  it('ends a running trial at once, so access stops now', () => {
    const later = new Date(now.getTime() + 2 * day);
    const ended = valueOf(endTrialNow(trialing(), later));

    expect(ended).toMatchObject({ status: 'trialing', trialEndsAt: later });
    expect(hasAccess(ended, later)).toBe(false);
  });

  it('leaves a trial that has already ended, and a paid subscription, alone', () => {
    const over = new Date(now.getTime() + 8 * day);
    expect(errorOf(endTrialNow(trialing(), over))).toEqual({ code: 'trial_already_over' });
    expect(errorOf(endTrialNow(active(), now))).toMatchObject({ code: 'invalid_transition' });
  });
});

describe('the trial AI allowance', () => {
  it('gives a new trial 25 AI uses, a Prep Agent week counting as 5', () => {
    expect(trialAiUses).toBe(25);
    expect(prepWeekTrialUses).toBe(5);
    expect(trialing().trialAiUsed).toBe(0);
    expect(trialAiLeft(trialing())).toBe(25);
    expect(trialAiLeft({ ...trialing(), trialAiUsed: 18 })).toBe(7);
    expect(trialAiLeft({ ...trialing(), trialAiUsed: 30 })).toBe(0);
  });

  it('has no allowance on a paid plan', () => {
    expect(trialAiLeft(active())).toBeNull();
  });

  it('starts fresh when the owner gives more trial days', () => {
    const used = { ...trialing(), trialAiUsed: 25 };
    expect(valueOf(grantTrialDays(used, 30, now)).trialAiUsed).toBe(0);
  });
});
