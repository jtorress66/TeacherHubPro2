import { describe, expect, it } from 'vitest';
import {
  createLunchDay,
  createLunchMenuPdf,
  type LocalDate,
  type LunchDay,
  type SchoolId,
} from '@thp/domain';
import type { LunchMenuRepository } from '@thp/ports';

/** Uses the shared fixtures: school-a, and school-b as another school. */
const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;
const date = (value: string) => value as LocalDate;

function lunch(on: string, menu: string, schoolId = schoolA, allergyNotes: string | null = null) {
  const made = createLunchDay({ schoolId, date: on, menu, allergyNotes });
  if (!made.ok || made.value === null) throw new Error('bad fixture');
  return made.value;
}

function pdf(fileName: string, schoolId = schoolA) {
  const made = createLunchMenuPdf({
    schoolId,
    fileName,
    bytes: new TextEncoder().encode('%PDF-1.7'),
    uploadedAt: new Date('2026-11-30T12:00:00.000Z'),
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
}

export function lunchMenuRepositoryContract(name: string, make: () => LunchMenuRepository): void {
  describe(`${name} (LunchMenuRepository contract)`, () => {
    it('keeps a week’s lunches and lists them by date, in their own school only', async () => {
      const repo = make();
      const week: LunchDay[] = [
        lunch('2026-12-02', 'Tacos'),
        lunch('2026-11-30', 'Soup', schoolA, 'Celery'),
      ];
      await repo.saveWeek(schoolA, date('2026-11-30'), week);
      await repo.saveWeek(schoolB, date('2026-11-30'), [lunch('2026-11-30', 'Theirs', schoolB)]);

      expect(await repo.listBetween(schoolA, date('2026-11-30'), date('2026-12-04'))).toEqual([
        lunch('2026-11-30', 'Soup', schoolA, 'Celery'),
        lunch('2026-12-02', 'Tacos'),
      ]);
      expect(await repo.listBetween(schoolA, date('2026-12-01'), date('2026-12-01'))).toEqual([]);
      expect((await repo.listBySchool(schoolB)).map((d) => d.menu)).toEqual(['Theirs']);
    });

    it('replaces the whole week when it is saved again, and leaves other weeks alone', async () => {
      const repo = make();
      await repo.saveWeek(schoolA, date('2026-11-23'), [lunch('2026-11-27', 'Pizza')]);
      await repo.saveWeek(schoolA, date('2026-11-30'), [
        lunch('2026-11-30', 'Soup'),
        lunch('2026-12-01', 'Rice'),
      ]);
      await repo.saveWeek(schoolA, date('2026-11-30'), [lunch('2026-12-01', 'Pasta')]);

      expect(await repo.listBySchool(schoolA)).toEqual([
        lunch('2026-11-27', 'Pizza'),
        lunch('2026-12-01', 'Pasta'),
      ]);
    });

    it('keeps one PDF per school, replaced by a new one and removed on request', async () => {
      const repo = make();
      expect(await repo.findPdf(schoolA)).toBeNull();
      await repo.savePdf(pdf('November.pdf'));
      await repo.savePdf(pdf('December.pdf'));
      await repo.savePdf(pdf('Theirs.pdf', schoolB));

      expect(await repo.findPdf(schoolA)).toEqual(pdf('December.pdf'));
      await repo.removePdf(schoolA);
      expect(await repo.findPdf(schoolA)).toBeNull();
      expect(await repo.findPdf(schoolB)).toEqual(pdf('Theirs.pdf', schoolB));
    });
  });
}
