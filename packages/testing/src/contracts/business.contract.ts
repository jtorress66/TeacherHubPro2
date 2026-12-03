import { describe, expect, it } from 'vitest';
import type { LocalDate } from '@thp/domain';
import type { AiSpendLedger, BusinessBriefRepository } from '@thp/ports';

const today = '2026-12-03' as LocalDate;
const yesterday = '2026-12-02' as LocalDate;
const at = (minutes: number) => new Date(Date.UTC(2026, 11, 3, 11, minutes));
const brief = {
  summary: 'Two new teachers signed up.',
  actions: [{ title: 'Welcome them', why: 'They are new.', target: 'users' as const }],
  costMicros: 16_000,
};

export function businessBriefRepositoryContract(
  name: string,
  make: () => Promise<BusinessBriefRepository>,
): void {
  describe(`${name} (BusinessBriefRepository contract)`, () => {
    it('claims a new day once, so two workers never write the same brief', async () => {
      const briefs = await make();
      expect(await briefs.claim(today, at(0))).toBe(true);
      expect(await briefs.claim(today, at(1))).toBe(false);
      expect((await briefs.findByDay(today))?.status).toBe('writing');
    });

    it('keeps a finished brief and lists the newest first', async () => {
      const briefs = await make();
      await briefs.claim(yesterday, at(0));
      await briefs.finish(yesterday, brief, at(1));
      await briefs.claim(today, at(2));
      await briefs.finish(today, { ...brief, summary: 'Today.' }, at(3));
      const saved = await briefs.findByDay(yesterday);
      expect(saved).toEqual({
        day: yesterday,
        status: 'ready',
        ...brief,
        updatedAt: at(1),
      });
      expect((await briefs.listRecent(5)).map((b) => b.day)).toEqual([today, yesterday]);
      expect(await briefs.listRecent(1)).toHaveLength(1);
      // A ready brief is never taken again.
      expect(await briefs.claim(today, at(30))).toBe(false);
    });

    it('takes a requested brief, and asks only when there is none yet', async () => {
      const briefs = await make();
      expect(await briefs.request(today, at(0))).toBe('requested');
      expect(await briefs.request(today, at(1))).toBe('exists');
      expect((await briefs.findByDay(today))?.status).toBe('requested');
      expect(await briefs.claim(today, at(2))).toBe(true);
      expect(await briefs.request(today, at(3))).toBe('exists');
    });

    it('lets a failed brief be asked for and written again, keeping what it cost', async () => {
      const briefs = await make();
      await briefs.claim(today, at(0));
      await briefs.fail(today, 500, at(1));
      const failed = await briefs.findByDay(today);
      expect(failed?.status).toBe('failed');
      expect(failed?.costMicros).toBe(500);
      expect(await briefs.request(today, at(2))).toBe('requested');
      expect(await briefs.claim(today, at(3))).toBe(true);
    });

    it('takes back a brief stuck writing for over 15 minutes', async () => {
      const briefs = await make();
      await briefs.claim(today, at(0));
      expect(await briefs.claim(today, at(10))).toBe(false);
      expect(await briefs.claim(today, at(16))).toBe(true);
    });

    it('finds nothing for a day without a brief', async () => {
      const briefs = await make();
      expect(await briefs.findByDay(today)).toBeNull();
      expect(await briefs.listRecent(5)).toEqual([]);
    });
  });
}

export function aiSpendLedgerContract(name: string, make: () => Promise<AiSpendLedger>): void {
  describe(`${name} (AiSpendLedger contract)`, () => {
    it('adds up a month’s spending across features, and keeps months apart', async () => {
      const ledger = await make();
      await ledger.record({ month: '2026-12', feature: 'brief', costMicros: 16_000, at: at(0) });
      await ledger.record({ month: '2026-12', feature: 'seo', costMicros: 4_000, at: at(1) });
      await ledger.record({ month: '2026-11', feature: 'brief', costMicros: 99_000, at: at(2) });
      expect(await ledger.spentInMonth('2026-12')).toBe(20_000);
      expect(await ledger.spentInMonth('2026-11')).toBe(99_000);
      expect(await ledger.spentInMonth('2027-01')).toBe(0);
    });
  });
}
