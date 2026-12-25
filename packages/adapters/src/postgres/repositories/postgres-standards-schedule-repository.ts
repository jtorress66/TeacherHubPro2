import type { Kysely, Selectable } from 'kysely';
import { mapBasisKey, type MapBasis, type SchoolId, type StandardsSchedule } from '@thp/domain';
import type { StandardsScheduleRepository } from '@thp/ports';
import { readJson, toJson } from '../mappers/columns.ts';
import { basisColumns, basisOf } from '../mappers/map-basis.ts';
import type { Database, StandardsSchedulesTable } from '../schema.ts';

function monthsOf(value: unknown): Record<string, number> {
  const months = readJson(value);
  if (typeof months !== 'object' || months === null) {
    throw new Error('Unexpected value in standards_schedules.months');
  }
  return Object.fromEntries(Object.entries(months).map(([code, month]) => [code, Number(month)]));
}

const scheduleOf = (row: Selectable<StandardsSchedulesTable>): StandardsSchedule => ({
  schoolId: row.school_id as SchoolId,
  basis: basisOf(row, 'standards_schedules'),
  firstMonth: row.first_month,
  months: monthsOf(row.months),
});

export class PostgresStandardsScheduleRepository implements StandardsScheduleRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async find(schoolId: SchoolId, basis: MapBasis): Promise<StandardsSchedule | null> {
    const row = await this.db
      .selectFrom('standards_schedules')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('map_key', '=', mapBasisKey(basis))
      .executeTakeFirst();
    return row === undefined ? null : scheduleOf(row);
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly StandardsSchedule[]> {
    const rows = await this.db
      .selectFrom('standards_schedules')
      .selectAll()
      .where('school_id', '=', schoolId)
      .orderBy('map_key')
      .execute();
    return rows.map(scheduleOf);
  }

  async save(schedule: StandardsSchedule): Promise<void> {
    const chosen = { first_month: schedule.firstMonth, months: toJson(schedule.months) };
    await this.db
      .insertInto('standards_schedules')
      .values({
        school_id: schedule.schoolId,
        map_key: mapBasisKey(schedule.basis),
        ...basisColumns(schedule.basis),
        ...chosen,
      })
      .onConflict((conflict) => conflict.columns(['school_id', 'map_key']).doUpdateSet(chosen))
      .execute();
  }

  async remove(schoolId: SchoolId, basis: MapBasis): Promise<void> {
    await this.db
      .deleteFrom('standards_schedules')
      .where('school_id', '=', schoolId)
      .where('map_key', '=', mapBasisKey(basis))
      .execute();
  }
}
