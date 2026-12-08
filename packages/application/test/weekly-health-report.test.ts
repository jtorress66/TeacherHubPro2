import { describe, expect, it } from 'vitest';
import { err, type HealthWeek, type LocalDate, type User } from '@thp/domain';
import type { AiCostMeter, UserDirectory } from '@thp/ports';
import {
  aHealthWeek,
  aUser,
  FakeGrowthMetrics,
  FakeHealthNotesWriter,
  FakeMailer,
  fakeMailTemplates,
  FixedClock,
  InMemoryAiSpendLedger,
  InMemoryBusinessHealthRepository,
} from '@thp/testing';
import { SendWeeklyHealthReport } from '../src/index.ts';

// Monday 2026-12-07: 6:30 and 7:30 in Puerto Rico (UTC-4).
const beforeSeven = new Date('2026-12-07T10:30:00Z');
const afterSeven = new Date('2026-12-07T11:30:00Z');
const lastWeek = '2026-11-30' as LocalDate;

const owner = aUser({
  id: 'owner' as User['id'],
  role: 'super_admin',
  email: 'owner@thp.com',
  language: 'es',
});

class CountingMeter implements AiCostMeter {
  total = 0;
  start() {
    this.total = 0;
  }
  spentMicros() {
    return this.total;
  }
}

const setup = (
  options: {
    now?: Date;
    notes?: FakeHealthNotesWriter;
    capCents?: number;
    briefTo?: string | null;
    weeks?: readonly HealthWeek[];
  } = {},
) => {
  const meter = new CountingMeter();
  const users: Pick<UserDirectory, 'listByRole'> = {
    listByRole: (role) => Promise.resolve(role === 'super_admin' ? [owner] : []),
  };
  const deps = {
    clock: new FixedClock(options.now ?? afterSeven),
    health: new InMemoryBusinessHealthRepository(),
    growth: new FakeGrowthMetrics({
      signups: [
        { at: new Date('2026-12-02T15:00:00Z'), channel: 'linkedin' },
        { at: new Date('2026-12-08T15:00:00Z'), channel: 'google' },
      ],
      customers: [{ channel: 'linkedin', count: 1 }],
      subscriptions: [{ planId: 'individual_monthly', quantity: 1 }],
    }),
    notesWriter: options.notes ?? new FakeHealthNotesWriter(),
    meter,
    aiSpend: new InMemoryAiSpendLedger(),
    capCents: options.capCents ?? 2500,
    userDirectory: users,
    mailer: new FakeMailer(),
    mailTemplates: fakeMailTemplates,
    appUrl: 'https://teacherhubpro.com',
    briefTo: options.briefTo === undefined ? 'owner@thp.com' : options.briefTo,
  };
  return deps;
};

const seeded = async (deps: ReturnType<typeof setup>) => {
  await deps.health.saveWeek(aHealthWeek({ week: lastWeek }));
  await deps.health.saveWeek(
    aHealthWeek({ week: '2026-11-23' as LocalDate, claudeCents: 200, income: null }),
  );
  await deps.health.saveFixedCost({
    id: 'render',
    name: 'Render',
    monthlyCents: 5200,
    createdAt: afterSeven,
  });
};

describe('SendWeeklyHealthReport', () => {
  it('emails last week’s numbers and the AI’s notes to the owner, once, on Monday from 7:00', async () => {
    const deps = setup();
    await seeded(deps);
    const send = new SendWeeklyHealthReport(deps);

    expect(await send.execute()).toBe('sent');
    expect(await send.execute()).toBe('not_due');

    expect(deps.mailer.outbox).toHaveLength(1);
    const mail = deps.mailer.outbox[0];
    expect(mail?.to).toBe('owner@thp.com');
    expect(mail?.subject).toBe('[es] weekly numbers 2026-11-30');
    expect(mail?.text).toContain('Two teachers signed up from LinkedIn.');
    expect(mail?.text).toContain('https://teacherhubpro.com/es/app/super-admin/health');

    // The notes see totals only: last week, the week before, income and channels.
    const report = deps.notesWriter.requests[0]?.report;
    expect(deps.notesWriter.requests[0]?.language).toBe('es');
    expect(report).toMatchObject({
      week: lastWeek,
      fixedWeeklyCents: 1200,
      // 10000 paid - 320 fees - 412 Claude - 1200 fixed (Bunny not counted yet).
      leftOverCents: 10000 - 320 - 412 - 1200,
      complete: false,
      weekBefore: { numbers: { week: '2026-11-23' } },
      monthlyRecurringCents: 999,
      payingSubscriptions: 1,
      signups: [{ channel: 'linkedin', count: 1 }],
      customers: [{ channel: 'linkedin', count: 1 }],
    });
  });

  it('waits for Monday 7:00, and for an address to send to', async () => {
    expect(await new SendWeeklyHealthReport(setup({ now: beforeSeven })).execute()).toBe('not_due');
    const noAddress = setup({ briefTo: null });
    expect(await new SendWeeklyHealthReport(noAddress).execute()).toBe('no_address');
    // Nothing was marked sent, so it goes out once an address is set.
    expect(await noAddress.health.lastSentReport()).toBeNull();
  });

  it('still sends the numbers without notes when the AI fails or the budget is used up', async () => {
    const failing = setup({ notes: new FakeHealthNotesWriter(err({ code: 'ai_unavailable' })) });
    await seeded(failing);
    expect(await new SendWeeklyHealthReport(failing).execute()).toBe('sent');
    expect(failing.mailer.outbox[0]?.text).not.toContain('LinkedIn');

    const broke = setup({ capCents: 0 });
    await seeded(broke);
    expect(await new SendWeeklyHealthReport(broke).execute()).toBe('sent');
    expect(broke.notesWriter.requests).toHaveLength(0);
  });

  it('sends even when last week’s numbers could not be read', async () => {
    const deps = setup();
    expect(await new SendWeeklyHealthReport(deps).execute()).toBe('sent');
    expect(deps.notesWriter.requests[0]?.report).toMatchObject({
      numbers: null,
      weekBefore: null,
      complete: false,
    });
  });
});
