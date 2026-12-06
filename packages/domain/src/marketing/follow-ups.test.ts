import { describe, expect, it } from 'vitest';
import { followUpDue, followUpHasUnsubscribe, type FollowUpFacts } from './follow-ups.ts';

const day = 24 * 60 * 60 * 1000;
const start = new Date('2026-12-01T12:00:00Z');
const at = (days: number) => new Date(start.getTime() + days * day);

const websiteLead = (overrides: Partial<FollowUpFacts> = {}): FollowUpFacts => ({
  lead: { source: 'contact', status: 'new', createdAt: start },
  account: null,
  sent: [],
  optedOut: false,
  now: at(0.1),
  ...overrides,
});

const trial = { status: 'trialing', trialEndsAt: at(7) } as const;
const signup = (overrides: Partial<FollowUpFacts> = {}): FollowUpFacts => ({
  lead: { source: 'signup', status: 'new', createdAt: start },
  account: trial,
  sent: [],
  optedOut: false,
  now: at(0.1),
  ...overrides,
});

describe('followUpDue for a website lead', () => {
  it('thanks a new lead from the contact form or the chat right away', () => {
    expect(followUpDue(websiteLead())).toBe('lead_thanks');
    expect(
      followUpDue(websiteLead({ lead: { source: 'chat', status: 'new', createdAt: start } })),
    ).toBe('lead_thanks');
  });

  it('does not thank a lead that came in more than 2 days ago', () => {
    expect(followUpDue(websiteLead({ now: at(2.5) }))).toBeNull();
  });

  it('follows up on day 4, once, until day 8', () => {
    const thanked = [{ kind: 'lead_thanks', sentAt: at(0.1) }] as const;
    expect(followUpDue(websiteLead({ sent: thanked, now: at(3.5) }))).toBeNull();
    expect(followUpDue(websiteLead({ sent: thanked, now: at(4) }))).toBe('lead_follow_up');
    expect(followUpDue(websiteLead({ sent: thanked, now: at(8) }))).toBeNull();
    expect(
      followUpDue(
        websiteLead({ sent: [...thanked, { kind: 'lead_follow_up', sentAt: at(4) }], now: at(6) }),
      ),
    ).toBeNull();
  });

  it('stops once the lead makes an account: the welcome email takes over', () => {
    expect(followUpDue(websiteLead({ account: trial }))).toBeNull();
    expect(
      followUpDue(
        websiteLead({ account: trial, sent: [{ kind: 'lead_thanks', sentAt: at(0) }], now: at(5) }),
      ),
    ).toBeNull();
  });

  it('sends no follow-up to someone who unsubscribed, but still answers their message', () => {
    expect(followUpDue(websiteLead({ optedOut: true }))).toBe('lead_thanks');
    expect(
      followUpDue(
        websiteLead({ optedOut: true, sent: [{ kind: 'lead_thanks', sentAt: at(0) }], now: at(5) }),
      ),
    ).toBeNull();
  });
});

describe('followUpDue for a new account', () => {
  it('welcomes a teacher whose trial is running', () => {
    expect(followUpDue(signup())).toBe('welcome');
    // Someone who signed up before these emails existed is welcomed while the trial runs.
    expect(
      followUpDue(signup({ lead: { source: 'signup', status: 'new', createdAt: at(-5) } })),
    ).toBe('welcome');
  });

  it('does not welcome an account whose trial is over or that is gone', () => {
    expect(followUpDue(signup({ now: at(7.5) }))).toBeNull();
    expect(followUpDue(signup({ account: null }))).toBeNull();
  });

  it('checks in on day 2 of the trial, after the welcome', () => {
    const welcomed = [{ kind: 'welcome', sentAt: at(0.1) }] as const;
    expect(followUpDue(signup({ sent: welcomed, now: at(1.5) }))).toBeNull();
    expect(followUpDue(signup({ sent: welcomed, now: at(2) }))).toBe('trial_check_in');
    expect(followUpDue(signup({ now: at(2) }))).toBe('welcome');
  });

  it('sends at most one email a day', () => {
    const welcomedLate = [{ kind: 'welcome', sentAt: at(3) }] as const;
    expect(followUpDue(signup({ sent: welcomedLate, now: at(3.5) }))).toBeNull();
    expect(followUpDue(signup({ sent: welcomedLate, now: at(4) }))).toBe('trial_check_in');
  });

  it('asks how the trial went 2 days after it ends, unless they subscribed', () => {
    const before = [
      { kind: 'welcome', sentAt: at(0) },
      { kind: 'trial_check_in', sentAt: at(2) },
    ] as const;
    expect(followUpDue(signup({ sent: before, now: at(8.5) }))).toBeNull();
    expect(followUpDue(signup({ sent: before, now: at(9) }))).toBe('after_trial');
    expect(
      followUpDue(signup({ sent: before, now: at(9), account: { ...trial, status: 'expired' } })),
    ).toBe('after_trial');
    expect(followUpDue(signup({ sent: before, now: at(14) }))).toBeNull();
    for (const status of ['active', 'past_due'] as const) {
      expect(
        followUpDue(signup({ sent: before, now: at(9), account: { ...trial, status } })),
      ).toBeNull();
    }
  });

  it('sends no check-ins to someone who unsubscribed', () => {
    expect(followUpDue(signup({ optedOut: true }))).toBe('welcome');
    const welcomed = [{ kind: 'welcome', sentAt: at(0) }] as const;
    expect(followUpDue(signup({ optedOut: true, sent: welcomed, now: at(2) }))).toBeNull();
    expect(followUpDue(signup({ optedOut: true, sent: welcomed, now: at(9) }))).toBeNull();
  });
});

describe('followUpDue for a closed lead', () => {
  it('sends nothing once the team marks the lead closed', () => {
    expect(
      followUpDue(websiteLead({ lead: { source: 'contact', status: 'closed', createdAt: start } })),
    ).toBeNull();
    expect(
      followUpDue(signup({ lead: { source: 'signup', status: 'closed', createdAt: start } })),
    ).toBeNull();
  });
});

describe('followUpHasUnsubscribe', () => {
  it('puts an unsubscribe link on the check-ins, not on the thank-you or the welcome', () => {
    expect(followUpHasUnsubscribe('lead_thanks')).toBe(false);
    expect(followUpHasUnsubscribe('welcome')).toBe(false);
    expect(followUpHasUnsubscribe('lead_follow_up')).toBe(true);
    expect(followUpHasUnsubscribe('trial_check_in')).toBe(true);
    expect(followUpHasUnsubscribe('after_trial')).toBe(true);
  });
});
