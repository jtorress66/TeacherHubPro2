import { describe, expect, it } from 'vitest';
import type {
  ResourceReportId,
  SchoolId,
  SharedResource,
  SharedResourceId,
  UserId,
} from '@thp/domain';
import type { ResourceReportRepository, SharedResourceRepository } from '@thp/ports';
import { aResourceReport, aSharedResource } from '../fixtures.ts';

/**
 * Shared suites for the shared library's stores. Postgres tests seed school-a with teacher-1 and
 * teacher-2, and school-b with teacher-3.
 */
const school = 'school-a' as SchoolId;
const other = 'school-b' as SchoolId;
const at = (iso: string) => new Date(iso);

const share = (id: string, overrides: Partial<SharedResource> = {}): SharedResource =>
  aSharedResource({
    id: id as SharedResourceId,
    sourceId: `source-${id}`,
    schoolId: school,
    teacherId: 'teacher-1' as UserId,
    ...overrides,
  });

/** One share in each state, in two schools. */
const library = () => [
  share('own-school', { createdAt: at('2026-12-10T00:00:00Z') }),
  share('own-network', {
    audience: 'network',
    createdAt: at('2026-12-11T00:00:00Z'),
    title: 'Planetas del Sistema Solar',
    summary: null,
    subject: 'science',
    grade: '5',
    language: 'es',
    standards: ['5-ESS1-1'],
    copies: 7,
  }),
  share('own-pending', { audience: 'network', status: 'pending' }),
  share('other-school', {
    schoolId: other,
    teacherId: 'teacher-3' as UserId,
    createdAt: at('2026-12-12T00:00:00Z'),
  }),
  share('other-network', {
    schoolId: other,
    teacherId: 'teacher-3' as UserId,
    audience: 'network',
    createdAt: at('2026-12-13T00:00:00Z'),
    copies: 2,
  }),
  share('other-pending', {
    schoolId: other,
    teacherId: 'teacher-3' as UserId,
    audience: 'network',
    status: 'pending',
  }),
  share('other-declined', {
    schoolId: other,
    teacherId: 'teacher-3' as UserId,
    audience: 'network',
    status: 'declined',
    reviewNote: 'Add answers',
  }),
  share('other-hidden', {
    schoolId: other,
    teacherId: 'teacher-3' as UserId,
    audience: 'network',
    status: 'hidden',
  }),
];

async function seeded(make: () => SharedResourceRepository) {
  const shares = make();
  for (const resource of library()) await shares.save(resource);
  return shares;
}

const ids = (rows: readonly SharedResource[]) => rows.map((r) => r.id);

export function sharedResourceRepositoryContract(
  name: string,
  make: () => SharedResourceRepository,
): void {
  describe(`${name} (shared library store)`, () => {
    it('keeps a share whole, found in its own school and by the work it came from', async () => {
      const shares = make();
      const resource = share('s1', { reviewNote: 'Note', reviewedAt: at('2026-12-20T00:00:00Z') });
      await shares.save(resource);
      expect(await shares.findById(school, resource.id)).toEqual(resource);
      expect(await shares.findById(other, resource.id)).toBeNull();
      expect(await shares.findBySource(school, 'source-s1')).toEqual(resource);
      expect(await shares.findBySource(other, 'source-s1')).toBeNull();
      expect(await shares.findBySource(school, 'source-none')).toBeNull();
    });

    it("lists a teacher's own shares in any status, newest first", async () => {
      const shares = await seeded(make);
      expect(ids(await shares.listByTeacher(school, 'teacher-1' as UserId))).toEqual([
        'own-pending',
        'own-network',
        'own-school',
      ]);
      expect(await shares.listByTeacher(other, 'teacher-1' as UserId)).toEqual([]);
    });

    it('saves changes and deletes only within the school', async () => {
      const shares = make();
      await shares.save(share('s1'));
      await shares.save(share('s1', { title: 'Renamed', status: 'hidden' }));
      expect((await shares.findById(school, 's1' as SharedResourceId))?.title).toBe('Renamed');
      await shares.delete(other, 's1' as SharedResourceId);
      expect(await shares.findById(school, 's1' as SharedResourceId)).not.toBeNull();
      await shares.delete(school, 's1' as SharedResourceId);
      expect(await shares.findById(school, 's1' as SharedResourceId)).toBeNull();
    });

    it("opens a school's own shares and approved shares for all, nothing else", async () => {
      const shares = await seeded(make);
      const visible = async (schoolId: SchoolId, id: string) =>
        (await shares.findVisible(schoolId, id as SharedResourceId))?.id ?? null;
      expect(await visible(school, 'own-school')).toBe('own-school');
      expect(await visible(school, 'other-network')).toBe('other-network');
      for (const hidden of ['other-school', 'other-pending', 'other-declined', 'other-hidden']) {
        expect(await visible(school, hidden)).toBeNull();
      }
      expect(await visible(school, 'own-pending')).toBeNull();
      expect(await visible(other, 'own-school')).toBeNull();
      expect(await visible(other, 'own-network')).toBe('own-network');
    });

    it('browses what a school may open, newest or most copied first, up to a limit', async () => {
      const shares = await seeded(make);
      expect(ids(await shares.browse(school, {}, 'newest', 10))).toEqual([
        'other-network',
        'own-network',
        'own-school',
      ]);
      expect(ids(await shares.browse(school, {}, 'copies', 10))).toEqual([
        'own-network',
        'other-network',
        'own-school',
      ]);
      expect(ids(await shares.browse(school, {}, 'newest', 1))).toEqual(['other-network']);
      expect(ids(await shares.browse(other, {}, 'newest', 10))).toEqual([
        'other-network',
        'other-school',
        'own-network',
      ]);
    });

    it('filters by type, subject, grade, language, standard and words', async () => {
      const shares = await seeded(make);
      const found = async (filter: Parameters<SharedResourceRepository['browse']>[1]) =>
        ids(await shares.browse(school, filter, 'newest', 10));
      expect(await found({ kind: 'plan' })).toHaveLength(3);
      expect(await found({ kind: 'game' })).toEqual([]);
      expect(await found({ subject: 'science' })).toEqual(['own-network']);
      expect(await found({ grade: '5' })).toEqual(['own-network']);
      expect(await found({ language: 'es' })).toEqual(['own-network']);
      expect(await found({ standard: 'ess1' })).toEqual(['own-network']);
      expect(await found({ text: 'PLANETAS' })).toEqual(['own-network']);
      expect(await found({ text: 'sístema' })).toEqual(['own-network']);
      expect(await found({ text: 'naming fractions' })).toEqual(['other-network', 'own-school']);
      expect(await found({ text: '100%_' })).toEqual([]);
    });

    it('counts copies', async () => {
      const shares = await seeded(make);
      await shares.countCopy('own-school' as SharedResourceId);
      await shares.countCopy('own-school' as SharedResourceId);
      expect((await shares.findById(school, 'own-school' as SharedResourceId))?.copies).toBe(2);
    });

    it("finds and lists every school's shares for the super admin", async () => {
      const shares = await seeded(make);
      expect((await shares.findAny('other-hidden' as SharedResourceId))?.status).toBe('hidden');
      expect(await shares.findAny('none' as SharedResourceId)).toBeNull();
      expect(ids(await shares.listAll('pending', 10)).sort()).toEqual([
        'other-pending',
        'own-pending',
      ]);
      expect(await shares.listAll(null, 3)).toHaveLength(3);
      expect(await shares.listAll(null, 10)).toHaveLength(8);
      expect(ids(await shares.listAll('shared', 10))).toEqual([
        'other-network',
        'other-school',
        'own-network',
        'own-school',
      ]);
    });
  });
}

export function resourceReportRepositoryContract(
  name: string,
  make: () => { shares: SharedResourceRepository; reports: ResourceReportRepository },
): void {
  describe(`${name} (shared library reports)`, () => {
    it('keeps reports newest first, knows who reported, and clears them per share', async () => {
      const { shares, reports } = make();
      await shares.save(share('s1'));
      await shares.save(share('s2'));
      const first = aResourceReport({ resourceId: 's1' as SharedResourceId, schoolId: school });
      const second = aResourceReport({
        id: 'report-2' as ResourceReportId,
        resourceId: 's2' as SharedResourceId,
        schoolId: other,
        reporterId: 'teacher-3' as UserId,
        reason: 'other',
        note: 'Wrong answers',
        createdAt: at('2026-12-20T15:00:00Z'),
      });
      await reports.save(first);
      await reports.save(second);
      expect(await reports.listAll(10)).toEqual([second, first]);
      expect(await reports.listAll(1)).toEqual([second]);
      expect(await reports.hasReported(first.resourceId, first.reporterId)).toBe(true);
      expect(await reports.hasReported(first.resourceId, 'teacher-3' as UserId)).toBe(false);
      await reports.deleteForResource('s1' as SharedResourceId);
      expect(await reports.listAll(10)).toEqual([second]);
    });
  });
}
