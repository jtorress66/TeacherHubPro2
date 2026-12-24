import type { Kysely, Selectable } from 'kysely';
import {
  assistantSubjects,
  gradeLevels,
  standardsListIds,
  type ClassId,
  type ClassMapRecord,
  type MapBasis,
  type SchoolId,
  type TaughtStandard,
} from '@thp/domain';
import type { ClassMapRepository } from '@thp/ports';
import { localDate, oneOf } from '../mappers/columns.ts';
import type { ClassMapsTable, ClassTaughtStandardsTable, Database } from '../schema.ts';

function mapOf(
  row: Selectable<ClassMapsTable>,
  marks: readonly Selectable<ClassTaughtStandardsTable>[],
): ClassMapRecord {
  return {
    schoolId: row.school_id as SchoolId,
    classId: row.class_id as ClassId,
    basis: {
      standardsList: oneOf(standardsListIds, row.standards_list, 'class_maps.standards_list'),
      subject: oneOf(assistantSubjects, row.subject, 'class_maps.subject'),
      grade: oneOf(gradeLevels, row.grade, 'class_maps.grade'),
      course: row.course,
    },
    taught: marks
      .filter((mark) => mark.class_id === row.class_id)
      .map(({ code, taught_on: day }) => ({
        code,
        taughtOn: localDate(day, 'class_taught_standards.taught_on'),
      })),
  };
}

export class PostgresClassMapRepository implements ClassMapRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async find(schoolId: SchoolId, classId: ClassId): Promise<ClassMapRecord | null> {
    const row = await this.db
      .selectFrom('class_maps')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('class_id', '=', classId)
      .executeTakeFirst();
    if (row === undefined) return null;
    const marks = await this.db
      .selectFrom('class_taught_standards')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('class_id', '=', classId)
      .orderBy('code')
      .execute();
    return mapOf(row, marks);
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly ClassMapRecord[]> {
    const [rows, marks] = await Promise.all([
      this.db
        .selectFrom('class_maps')
        .selectAll()
        .where('school_id', '=', schoolId)
        .orderBy('class_id')
        .execute(),
      this.db
        .selectFrom('class_taught_standards')
        .selectAll()
        .where('school_id', '=', schoolId)
        .orderBy('code')
        .execute(),
    ]);
    return rows.map((row) => mapOf(row, marks));
  }

  async setBasis(schoolId: SchoolId, classId: ClassId, basis: MapBasis): Promise<void> {
    const chosen = {
      standards_list: basis.standardsList,
      subject: basis.subject,
      grade: basis.grade,
      course: basis.course,
    };
    await this.db
      .insertInto('class_maps')
      .values({ class_id: classId, school_id: schoolId, ...chosen })
      .onConflict((conflict) => conflict.column('class_id').doUpdateSet(chosen))
      .execute();
  }

  async markTaught(schoolId: SchoolId, classId: ClassId, taught: TaughtStandard): Promise<void> {
    await this.db
      .insertInto('class_taught_standards')
      .values({
        class_id: classId,
        school_id: schoolId,
        code: taught.code,
        taught_on: taught.taughtOn,
      })
      .onConflict((conflict) =>
        conflict.columns(['class_id', 'code']).doUpdateSet({ taught_on: taught.taughtOn }),
      )
      .execute();
  }

  async unmarkTaught(schoolId: SchoolId, classId: ClassId, code: string): Promise<void> {
    await this.db
      .deleteFrom('class_taught_standards')
      .where('school_id', '=', schoolId)
      .where('class_id', '=', classId)
      .where('code', '=', code)
      .execute();
  }
}
