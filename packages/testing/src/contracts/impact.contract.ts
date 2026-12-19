import { describe, expect, it } from 'vitest';
import { shareImpactReport, type ImpactReportId, type SchoolId } from '@thp/domain';
import type { ImpactReportRepository } from '@thp/ports';
import { anImpactReport } from '../fixtures.ts';

/** Shared suite for the impact reports store. Postgres tests seed school-a and school-b. */
export function impactReportRepositoryContract(
  name: string,
  make: () => ImpactReportRepository,
): void {
  const school = 'school-a' as SchoolId;
  const other = 'school-b' as SchoolId;
  const at = (iso: string) => new Date(iso);

  describe(`${name} (impact reports store)`, () => {
    it("keeps a school's reports newest first, exactly as published, only in that school", async () => {
      const reports = make();
      const first = anImpactReport({ schoolId: school });
      const second = anImpactReport({
        id: 'impact-2' as ImpactReportId,
        schoolId: school,
        summary: 'Reading grew most.',
        inTotals: true,
        publishedAt: at('2026-12-20T15:00:00Z'),
      });
      await reports.save(first);
      await reports.save(second);
      await reports.save(anImpactReport({ id: 'impact-3' as ImpactReportId, schoolId: other }));
      expect((await reports.listBySchool(school)).map((r) => r.id)).toEqual([
        'impact-2',
        'impact-1',
      ]);
      expect(await reports.findById(school, first.id)).toEqual(first);
      expect(await reports.findById(school, second.id)).toEqual(second);
      expect(await reports.findById(other, first.id)).toBeNull();
    });

    it('finds a shared report by the hash of its link, until the link is turned off', async () => {
      const reports = make();
      const shared = shareImpactReport(
        anImpactReport({ schoolId: school }),
        'hash-1',
        at('2026-12-20T15:00:00Z'),
      );
      await reports.save(shared);
      expect(await reports.findByShareHash('hash-1')).toEqual(shared);
      expect(await reports.findByShareHash('hash-2')).toBeNull();
      await reports.save({ ...shared, share: null });
      expect(await reports.findByShareHash('hash-1')).toBeNull();
    });

    it('deletes only within the school', async () => {
      const reports = make();
      const report = anImpactReport({ schoolId: school });
      await reports.save(report);
      await reports.delete(other, report.id);
      expect(await reports.findById(school, report.id)).not.toBeNull();
      await reports.delete(school, report.id);
      expect(await reports.findById(school, report.id)).toBeNull();
    });

    it("lists every school's reports for the super admin, newest first, up to a limit", async () => {
      const reports = make();
      await reports.save(anImpactReport({ schoolId: school }));
      await reports.save(
        anImpactReport({
          id: 'impact-2' as ImpactReportId,
          schoolId: other,
          publishedAt: at('2026-12-20T15:00:00Z'),
        }),
      );
      expect((await reports.listAll(10)).map((r) => r.id)).toEqual(['impact-2', 'impact-1']);
      expect((await reports.listAll(1)).map((r) => r.id)).toEqual(['impact-2']);
    });
  });
}
