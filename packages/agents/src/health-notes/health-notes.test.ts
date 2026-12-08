import { describe, expect, it } from 'vitest';
import type { LocalDate } from '@thp/domain';
import type { WeeklyHealthReport } from '@thp/ports';
import { aHealthWeek, FakeLlmClient } from '@thp/testing';
import { HealthNotesAgent, healthNotesData, healthNotesSystemPrompt } from './health-notes.ts';

const report = (overrides: Partial<WeeklyHealthReport> = {}): WeeklyHealthReport => ({
  week: '2026-11-30' as LocalDate,
  numbers: aHealthWeek({
    income: { grossCents: 2997, feeCents: 177, refundCents: 0 },
    claudeCents: 900,
    bunnyCents: 45,
    sources: { income: 'live', claude: 'live', bunny: 'live' },
  }),
  fixedWeeklyCents: 705,
  leftOverCents: 2997 - 177 - 900 - 45 - 705,
  complete: true,
  weekBefore: null,
  monthlyRecurringCents: 2997,
  payingSubscriptions: 3,
  signups: [
    { channel: 'linkedin', count: 4 },
    { channel: 'google', count: 2 },
  ],
  customers: [{ channel: 'linkedin', count: 3 }],
  ...overrides,
});

const reply = (notes: unknown) => JSON.stringify({ notes });

describe('healthNotesData', () => {
  it('gives the model dollars and channel names, and says what is not known', () => {
    expect(
      healthNotesData(report({ numbers: null, complete: false, leftOverCents: -705 })),
    ).toMatchObject({
      week: '2026-11-30',
      customersPaid: null,
      claudeBill: null,
      leftOver: '-7.05',
      allCostsKnown: false,
      monthlyRecurringIncome: '29.97',
      signupsLastWeek: [
        { channel: 'linkedin', count: 4 },
        { channel: 'google', count: 2 },
      ],
    });
    expect(healthNotesData(report())).toMatchObject({
      customersPaid: '29.97',
      stripeFees: '1.77',
      claudeBill: '9.00',
      bunnyBill: '0.45',
      fixedCosts: '7.05',
    });
  });
});

describe('HealthNotesAgent', () => {
  it('writes 2 or 3 notes in the owner’s language from the totals only', async () => {
    const llm = new FakeLlmClient().replyWith(
      reply([
        'LinkedIn brought 4 sign-ups, twice as many as Google.',
        'Claude cost $9.00, the largest cost of the week.',
      ]),
    );
    const notes = await new HealthNotesAgent(llm).write({ language: 'es', report: report() });
    expect(notes).toEqual({
      ok: true,
      value: [
        'LinkedIn brought 4 sign-ups, twice as many as Google.',
        'Claude cost $9.00, the largest cost of the week.',
      ],
    });
    const sent = llm.requests[0];
    const prompt = sent?.messages[0]?.content ?? '';
    expect(sent?.system).toBe(healthNotesSystemPrompt);
    expect(prompt).toContain('Spanish');
    expect(prompt).toContain('"claudeBill":"9.00"');
    expect(prompt.startsWith(sent?.messages[0]?.stablePrefix ?? '-')).toBe(true);
  });

  it('asks again when a note invents a number', async () => {
    const llm = new FakeLlmClient()
      .replyWith(reply(['Revenue grew 40 dollars.', 'LinkedIn brought 4 sign-ups.']))
      .replyWith(reply(['LinkedIn brought 4 sign-ups.', 'Claude cost $9.00.']));
    const notes = await new HealthNotesAgent(llm).write({ language: 'en', report: report() });
    expect(notes.ok && notes.value).toEqual(['LinkedIn brought 4 sign-ups.', 'Claude cost $9.00.']);
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('40');
  });

  it('asks again for too few, too many or too long notes, or a cut-off reply', async () => {
    const tooMany = ['A 4.', 'B 4.', 'C 4.', 'D 4.'];
    for (const bad of [reply(['Only one note.']), reply(tooMany), reply(['x'.repeat(300), 'y'])]) {
      const llm = new FakeLlmClient().replyWith(bad).replyWith(bad);
      const notes = await new HealthNotesAgent(llm).write({ language: 'en', report: report() });
      expect(notes).toEqual({ ok: false, error: { code: 'invalid_output' } });
    }
    const cut = new FakeLlmClient()
      .replyWith(reply(['a', 'b']), 'max_tokens')
      .replyWith(reply(['LinkedIn brought 4 sign-ups.', 'Claude cost $9.00.']));
    expect((await new HealthNotesAgent(cut).write({ language: 'en', report: report() })).ok).toBe(
      true,
    );
  });

  it('gives up when the model is down or keeps replying badly', async () => {
    const down = new FakeLlmClient().failWith('unavailable');
    expect((await new HealthNotesAgent(down).write({ language: 'en', report: report() })).ok).toBe(
      false,
    );
    const bad = new FakeLlmClient().replyWith('not json').replyWith('still not');
    expect((await new HealthNotesAgent(bad).write({ language: 'en', report: report() })).ok).toBe(
      false,
    );
  });
});
