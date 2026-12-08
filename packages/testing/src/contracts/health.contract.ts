import { describe, expect, it } from 'vitest';
import type { FixedCost, HealthWeek, LocalDate } from '@thp/domain';
import type { BusinessHealthRepository } from '@thp/ports';

const at = (hour: number, day = 7) => new Date(Date.UTC(2026, 11, day, hour));

export const aHealthWeek = (overrides: Partial<HealthWeek> = {}): HealthWeek => ({
  week: '2026-11-30' as LocalDate,
  income: { grossCents: 10000, feeCents: 320, refundCents: 0 },
  claudeCents: 412,
  bunnyCents: null,
  sources: { income: 'live', claude: 'live', bunny: 'starting' },
  updatedAt: at(10),
  ...overrides,
});

const aFixedCost = (overrides: Partial<FixedCost> = {}): FixedCost => ({
  id: 'cost-1',
  name: 'Render',
  monthlyCents: 2500,
  createdAt: at(9),
  ...overrides,
});

export function businessHealthRepositoryContract(
  name: string,
  make: () => Promise<BusinessHealthRepository>,
): void {
  describe(`${name} (BusinessHealthRepository contract)`, () => {
    it('keeps one row per week, replaced on each refresh, newest first', async () => {
      const health = await make();
      expect(await health.lastRefreshedAt()).toBeNull();
      const older = aHealthWeek();
      const newer = aHealthWeek({
        week: '2026-12-07' as LocalDate,
        income: null,
        sources: { income: 'not_connected', claude: 'live', bunny: 'live' },
        bunnyCents: 90,
        updatedAt: at(11),
      });
      await health.saveWeek(older);
      await health.saveWeek(newer);
      await health.saveWeek({ ...older, claudeCents: 500, updatedAt: at(12) });

      expect(await health.recentWeeks(5)).toEqual([
        newer,
        { ...older, claudeCents: 500, updatedAt: at(12) },
      ]);
      expect(await health.recentWeeks(1)).toEqual([newer]);
      expect(await health.lastRefreshedAt()).toEqual(at(12));
    });

    it('keeps one bill reading a day, and lists those since a day, oldest first', async () => {
      const health = await make();
      await health.saveBillReading({ day: '2026-12-01' as LocalDate, monthCents: 40 });
      await health.saveBillReading({ day: '2026-12-02' as LocalDate, monthCents: 80 });
      await health.saveBillReading({ day: '2026-12-02' as LocalDate, monthCents: 90 });
      await health.saveBillReading({ day: '2026-11-20' as LocalDate, monthCents: 700 });
      expect(await health.billReadingsSince('2026-12-01' as LocalDate)).toEqual([
        { day: '2026-12-01', monthCents: 40 },
        { day: '2026-12-02', monthCents: 90 },
      ]);
    });

    it('sends each week’s email once, and remembers the newest week sent', async () => {
      const health = await make();
      expect(await health.lastSentReport()).toBeNull();
      expect(await health.claimReport('2026-11-30' as LocalDate, at(11))).toBe(true);
      expect(await health.claimReport('2026-11-30' as LocalDate, at(12))).toBe(false);
      expect(await health.claimReport('2026-11-23' as LocalDate, at(12))).toBe(true);
      expect(await health.lastSentReport()).toBe('2026-11-30');
    });

    it('keeps the fixed costs, oldest first, and removes one', async () => {
      const health = await make();
      await health.saveFixedCost(aFixedCost());
      await health.saveFixedCost(
        aFixedCost({ id: 'cost-2', name: 'Hostinger', monthlyCents: 399, createdAt: at(10) }),
      );
      expect((await health.listFixedCosts()).map((c) => c.name)).toEqual(['Render', 'Hostinger']);
      await health.removeFixedCost('cost-1');
      expect(await health.listFixedCosts()).toEqual([
        aFixedCost({ id: 'cost-2', name: 'Hostinger', monthlyCents: 399, createdAt: at(10) }),
      ]);
      await health.removeFixedCost('missing');
    });
  });
}
