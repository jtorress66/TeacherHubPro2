import { describe, expect, it } from 'vitest';
import type { SchoolId } from '@thp/domain';
import type { SampleSchoolRepository, SchoolNames, SchoolRepository } from '@thp/ports';
import { aSchool } from '../fixtures.ts';

export interface SchoolNamesSetup {
  readonly names: SchoolNames;
  readonly schools: SchoolRepository;
  readonly sampleSchools: SampleSchoolRepository;
}

const luna = 'names-luna' as SchoolId;
const sol = 'names-sol' as SchoolId;
const sample = 'names-sample' as SchoolId;

/** The behaviour every SchoolNames must have. */
export function schoolNamesContract(name: string, make: () => Promise<SchoolNamesSetup>): void {
  describe(`${name} (SchoolNames)`, () => {
    it('finds a name another school uses, whatever the capitals, accents or spaces', async () => {
      const { names, schools } = await make();
      await schools.save(aSchool({ id: luna, name: 'Colegio San José' }));
      await schools.save(aSchool({ id: sol, name: 'Escuela Sol' }));

      expect(await names.isTaken('colegio  san jose', sol)).toBe(true);
      expect(await names.isTaken('Colegio San Juan', sol)).toBe(false);
    });

    it("does not count the school's own name", async () => {
      const { names, schools } = await make();
      await schools.save(aSchool({ id: luna, name: 'Colegio San José' }));

      expect(await names.isTaken('Colegio San José', luna)).toBe(false);
    });

    it('sees a new name once a school is renamed', async () => {
      const { names, schools } = await make();
      await schools.save(aSchool({ id: luna, name: 'Escuela Luna' }));
      await schools.save(aSchool({ id: luna, name: 'Escuela Luna Nueva' }));

      expect(await names.isTaken('Escuela Luna', sol)).toBe(false);
      expect(await names.isTaken('Escuela Luna Nueva', sol)).toBe(true);
    });

    it('ignores sample schools', async () => {
      const { names, schools, sampleSchools } = await make();
      await schools.save(aSchool({ id: sample, name: 'Riverside Elementary' }));
      const startedAt = new Date('2026-12-01T00:00:00Z');
      await sampleSchools.save({
        schoolId: sample,
        startedAt,
        endsAt: new Date('2026-12-02T00:00:00Z'),
        aiTriesUsed: 0,
      });

      expect(await names.isTaken('Riverside Elementary', luna)).toBe(false);
    });
  });
}
