import type { Kysely, Selectable } from 'kysely';
import type {
  ChosenReview,
  ClassId,
  ClassMapRecord,
  MapBasis,
  SchoolId,
  TaughtStandard,
} from '@thp/domain';
import type { ClassMapRepository } from '@thp/ports';
import { localDate } from '../mappers/columns.ts';
import { basisColumns, basisOf } from '../mappers/map-basis.ts';
import type {
  ClassMapsTable,
  ClassReviewsTable,
  ClassTaughtStandardsTable,
  Database,
} from '../schema.ts';

function mapOf(
  row: Selectable<ClassMapsTable>,
  marks: readonly Selectable<ClassTaughtStandardsTable>[],
  reviews: readonly Selectable<ClassReviewsTable>[],
): ClassMapRecord {
  return {
    schoolId: row.school_id as SchoolId,
    classId: row.class_id as ClassId,
    basis: basisOf(row, 'class_maps'),
    taught: marks
      .filter((mark) => mark.class_id === row.class_id)
      .map(({ code, taught_on: day }) => ({
        code,
        taughtOn: localDate(day, 'class_taught_standards.taught_on'),
      })),
    reviews: reviews
      .filter((review) => review.class_id === row.class_id)
      .map(({ code, earlier_code: earlier }) => ({ code, earlier })),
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
    const reviews = await this.db
      .selectFrom('class_reviews')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('class_id', '=', classId)
      .orderBy('code')
      .orderBy('earlier_code')
      .execute();
    return mapOf(row, marks, reviews);
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly ClassMapRecord[]> {
    const [rows, marks, reviews] = await Promise.all([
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
      this.db
        .selectFrom('class_reviews')
        .selectAll()
        .where('school_id', '=', schoolId)
        .orderBy('code')
        .orderBy('earlier_code')
        .execute(),
    ]);
    return rows.map((row) => mapOf(row, marks, reviews));
  }

  async setBasis(schoolId: SchoolId, classId: ClassId, basis: MapBasis): Promise<void> {
    const chosen = basisColumns(basis);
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

  async addReview(schoolId: SchoolId, classId: ClassId, review: ChosenReview): Promise<void> {
    await this.db
      .insertInto('class_reviews')
      .values({
        class_id: classId,
        school_id: schoolId,
        code: review.code,
        earlier_code: review.earlier,
      })
      .onConflict((conflict) => conflict.columns(['class_id', 'code', 'earlier_code']).doNothing())
      .execute();
  }

  async removeReview(schoolId: SchoolId, classId: ClassId, review: ChosenReview): Promise<void> {
    await this.db
      .deleteFrom('class_reviews')
      .where('school_id', '=', schoolId)
      .where('class_id', '=', classId)
      .where('code', '=', review.code)
      .where('earlier_code', '=', review.earlier)
      .execute();
  }
}
