import { describe, expect, it } from 'vitest';
import { activateSubscription } from '@thp/domain';
import { aSubscription, unwrap } from '@thp/testing';
import {
  planBadge,
  planPriceParts,
  trialAiLabel,
  trialAiNotice,
  planPrice as rawPlanPrice,
  totalPrice as rawTotalPrice,
  yearlyPerMonth as rawYearlyPerMonth,
  yearlySavingPercent,
} from './plan-display.ts';

/** Intl puts a non-breaking space between amount and currency in some languages. */
const nonBreakingSpace = String.fromCharCode(160);
const plain = (text: string) => text.replaceAll(nonBreakingSpace, ' ');
const planPrice = (...args: Parameters<typeof rawPlanPrice>) => plain(rawPlanPrice(...args));
const totalPrice = (...args: Parameters<typeof rawTotalPrice>) => plain(rawTotalPrice(...args));
const yearlyPerMonth = (...args: Parameters<typeof rawYearlyPerMonth>) =>
  plain(rawYearlyPerMonth(...args));

describe('planPrice', () => {
  it('shows each plan price in the page language', () => {
    expect(planPrice('individual_monthly', 'en')).toBe('$9.99 per month');
    expect(planPrice('individual_yearly', 'en')).toBe('$79.00 per year');
    expect(planPrice('school', 'en')).toBe('$6.00 per teacher per month, billed yearly');
    expect(planPrice('district', 'es')).toBe('$4.00 por maestro al mes, facturado anualmente');
  });

  it('writes Spanish prices as Puerto Rico does, and keeps the usual decimal comma in French', () => {
    expect(planPrice('individual_monthly', 'es')).toBe('$9.99 al mes');
    expect(planPrice('individual_monthly', 'fr')).toBe('9,99 $US par mois');
  });
});

describe('planPriceParts', () => {
  it('splits a price so its amount can be shown large, whatever the word order', () => {
    expect(planPriceParts('school', 'en')).toEqual({
      before: '',
      amount: '$6.00',
      after: 'per teacher per month, billed yearly',
    });
    expect(planPriceParts('school', 'zh')).toEqual({
      before: '每位教师每月',
      amount: 'US$6.00',
      after: '按年计费',
    });
  });
});

describe('totalPrice', () => {
  it('shows what one invoice costs for the seats chosen', () => {
    expect(totalPrice('school', 12, 'en')).toBe('$864.00');
    expect(totalPrice('individual_monthly', 1, 'es')).toBe('$9.99');
    expect(totalPrice('school', 250, 'es')).toBe('$18,000.00');
  });
});

describe('planBadge', () => {
  const trial = aSubscription();
  const periodEnd = new Date('2027-09-01T00:00:00Z');

  it('counts the free days left, with a special message for the last day', () => {
    expect(planBadge(trial, { hasAccess: true, trialDaysLeft: 7, owner: false }, 'en')).toBe(
      'Free trial: 7 days left',
    );
    expect(planBadge(trial, { hasAccess: true, trialDaysLeft: 1, owner: false }, 'es')).toBe(
      'Prueba gratis: último día',
    );
    expect(planBadge(trial, { hasAccess: false, trialDaysLeft: 0, owner: false }, 'en')).toBe(
      'Free trial',
    );
  });

  it('names a paid plan, with the teachers on School and District plans', () => {
    const school = unwrap(
      activateSubscription(trial, { currentPeriodEnd: periodEnd, planId: 'school', quantity: 12 }),
    );
    const individual = unwrap(activateSubscription(trial, { currentPeriodEnd: periodEnd }));

    expect(planBadge(school, { hasAccess: true, trialDaysLeft: null, owner: false }, 'en')).toBe(
      'School · 12 teachers',
    );
    expect(planBadge(school, { hasAccess: true, trialDaysLeft: null, owner: false }, 'es')).toBe(
      'Escuela · 12 maestros',
    );
    expect(
      planBadge(individual, { hasAccess: true, trialDaysLeft: null, owner: false }, 'en'),
    ).toBe('Individual monthly');
  });

  it('shows full owner access for a super admin, whatever the plan', () => {
    const owner = { hasAccess: true, trialDaysLeft: null, owner: true };
    expect(planBadge(trial, owner, 'en')).toBe('Owner: full access');
    expect(planBadge(null, owner, 'es')).toBe('Propietario: acceso completo');
  });

  it('shows nothing for a school without a subscription', () => {
    expect(planBadge(null, { hasAccess: false, trialDaysLeft: null, owner: false }, 'en')).toBe('');
  });
});

describe('trialAiLabel', () => {
  const trial = aSubscription();
  const access = { hasAccess: true, trialDaysLeft: 5, owner: false };

  it('counts the trial AI uses left, in the page language', () => {
    expect(trialAiLabel({ ...trial, trialAiUsed: 7 }, access, 'en')).toBe('18 of 25 AI uses left');
    expect(trialAiLabel({ ...trial, trialAiUsed: 25 }, access, 'es')).toBe(
      'Quedan 0 de 25 usos de IA',
    );
  });

  it('shows nothing on a paid plan, for the owner, or once the trial has ended', () => {
    const paid = unwrap(
      activateSubscription(trial, { currentPeriodEnd: new Date('2027-09-01T00:00:00Z') }),
    );
    expect(trialAiLabel(paid, { ...access, trialDaysLeft: null }, 'en')).toBeNull();
    expect(trialAiLabel(trial, { ...access, owner: true }, 'en')).toBeNull();
    expect(trialAiLabel(trial, { ...access, hasAccess: false }, 'en')).toBeNull();
    expect(trialAiLabel(null, access, 'en')).toBeNull();
  });
});

describe('trialAiNotice', () => {
  const trial = aSubscription();
  const access = { hasAccess: true, trialDaysLeft: 5, owner: false };

  it('tells a trial school how many AI uses are left and that a paid plan has no limit', () => {
    expect(trialAiNotice({ ...trial, trialAiUsed: 1 }, access, 'en')).toEqual({
      text: '24 of 25 AI uses left · A paid plan has no AI limit.',
      usedUp: false,
    });
    expect(trialAiNotice({ ...trial, trialAiUsed: 1 }, access, 'es')?.text).toBe(
      'Quedan 24 de 25 usos de IA · Un plan pagado no tiene límite de IA.',
    );
  });

  it('marks the uses as spent once none are left', () => {
    expect(trialAiNotice({ ...trial, trialAiUsed: 25 }, access, 'en')?.usedUp).toBe(true);
  });

  it('shows nothing on a paid plan, for the owner, or once the trial has ended', () => {
    const paid = unwrap(
      activateSubscription(trial, { currentPeriodEnd: new Date('2027-09-01T00:00:00Z') }),
    );
    expect(trialAiNotice(paid, { ...access, trialDaysLeft: null }, 'en')).toBeNull();
    expect(trialAiNotice(trial, { ...access, owner: true }, 'en')).toBeNull();
    expect(trialAiNotice(trial, { ...access, hasAccess: false }, 'en')).toBeNull();
    expect(trialAiNotice(null, access, 'en')).toBeNull();
  });
});

describe('yearlySavingPercent', () => {
  it('compares the yearly plan with twelve months of the monthly plan, rounded down', () => {
    // $79.00 a year against 12 × $9.99 = $119.88: 34% less.
    expect(yearlySavingPercent()).toBe(34);
  });
});

describe('yearlyPerMonth', () => {
  it('shows what the yearly plan comes to each month, from the catalog price', () => {
    expect(yearlyPerMonth('en')).toBe('$6.58 a month, billed yearly');
    expect(yearlyPerMonth('es')).toBe('$6.58 al mes, facturado anualmente');
  });
});
