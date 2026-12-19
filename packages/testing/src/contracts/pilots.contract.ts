import { describe, expect, it } from 'vitest';
import type { ClassId, PilotId, SchoolId } from '@thp/domain';
import type { PilotRepository } from '@thp/ports';
import { aFinishedPilot, aPilot } from '../fixtures.ts';

/** Shared suite for the pilots store. Postgres tests seed school-a and school-b. */
export function pilotRepositoryContract(name: string, make: () => PilotRepository): void {
  const school = 'school-a' as SchoolId;
  const other = 'school-b' as SchoolId;
  const at = (iso: string) => new Date(iso);

  describe(`${name} (pilots store)`, () => {
    it("keeps a school's pilots newest first, only in that school", async () => {
      const pilots = make();
      const first = aPilot({
        schoolId: school,
        classIds: ['class-1' as ClassId, 'class-2' as ClassId],
        createdAt: at('2026-12-18T15:00:00Z'),
      });
      const second = aFinishedPilot({
        id: 'pilot-2' as PilotId,
        schoolId: school,
        lesson: 'Short quizzes helped.',
        createdAt: at('2026-12-19T15:00:00Z'),
      });
      await pilots.save(first);
      await pilots.save(second);
      await pilots.save(aPilot({ id: 'pilot-3' as PilotId, schoolId: other }));
      expect((await pilots.listBySchool(school)).map((p) => p.id)).toEqual(['pilot-2', 'pilot-1']);
      expect(await pilots.findById(school, first.id)).toEqual(first);
      expect(await pilots.findById(school, second.id)).toEqual(second);
      expect(await pilots.findById(other, first.id)).toBeNull();
      expect((await pilots.listBySchool(other)).map((p) => p.id)).toEqual(['pilot-3']);
    });

    it('saves changes and deletes only within the school', async () => {
      const pilots = make();
      const pilot = aPilot({ schoolId: school });
      await pilots.save(pilot);
      const finished = aFinishedPilot({ schoolId: school, updatedAt: at('2027-01-20T15:00:00Z') });
      await pilots.save(finished);
      expect(await pilots.findById(school, pilot.id)).toEqual(finished);
      await pilots.delete(other, pilot.id);
      expect(await pilots.findById(school, pilot.id)).not.toBeNull();
      await pilots.delete(school, pilot.id);
      expect(await pilots.findById(school, pilot.id)).toBeNull();
    });

    it("lists every school's pilots for the super admin, newest first, up to a limit", async () => {
      const pilots = make();
      await pilots.save(aPilot({ schoolId: school, createdAt: at('2026-12-18T15:00:00Z') }));
      await pilots.save(
        aPilot({
          id: 'pilot-2' as PilotId,
          schoolId: other,
          createdAt: at('2026-12-19T15:00:00Z'),
        }),
      );
      expect((await pilots.listAll(10)).map((p) => p.id)).toEqual(['pilot-2', 'pilot-1']);
      expect((await pilots.listAll(1)).map((p) => p.id)).toEqual(['pilot-2']);
    });
  });
}
