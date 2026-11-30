import type { Kysely } from 'kysely';
import {
  addDays,
  type LocalDate,
  type LunchDay,
  type LunchMenuPdf,
  type SchoolId,
} from '@thp/domain';
import type { LunchMenuRepository } from '@thp/ports';
import { localDate } from '../mappers/columns.ts';
import type { Database, LunchDaysTable, LunchMenuPdfsTable } from '../schema.ts';

const toDay = (row: LunchDaysTable): LunchDay => ({
  schoolId: row.school_id as SchoolId,
  date: localDate(row.date, 'lunch_days.date'),
  menu: row.menu,
  allergyNotes: row.allergy_notes,
});

const toPdf = (row: LunchMenuPdfsTable): LunchMenuPdf => ({
  schoolId: row.school_id as SchoolId,
  fileName: row.file_name,
  size: row.size,
  uploadedAt: row.uploaded_at,
  key: row.key,
});

export class PostgresLunchMenuRepository implements LunchMenuRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async saveWeek(schoolId: SchoolId, monday: LocalDate, days: readonly LunchDay[]): Promise<void> {
    await this.db.transaction().execute(async (trx) => {
      await trx
        .deleteFrom('lunch_days')
        .where('school_id', '=', schoolId)
        .where('date', '>=', monday)
        .where('date', '<=', addDays(monday, 4))
        .execute();
      if (days.length === 0) return;
      await trx
        .insertInto('lunch_days')
        .values(
          days.map((day) => ({
            school_id: day.schoolId,
            date: day.date,
            menu: day.menu,
            allergy_notes: day.allergyNotes,
          })),
        )
        .execute();
    });
  }

  async listBetween(
    schoolId: SchoolId,
    from: LocalDate,
    to: LocalDate,
  ): Promise<readonly LunchDay[]> {
    const rows = await this.db
      .selectFrom('lunch_days')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('date', '>=', from)
      .where('date', '<=', to)
      .orderBy('date')
      .execute();
    return rows.map(toDay);
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly LunchDay[]> {
    const rows = await this.db
      .selectFrom('lunch_days')
      .selectAll()
      .where('school_id', '=', schoolId)
      .orderBy('date')
      .execute();
    return rows.map(toDay);
  }

  async findPdf(schoolId: SchoolId): Promise<LunchMenuPdf | null> {
    const row = await this.db
      .selectFrom('lunch_menu_pdfs')
      .selectAll()
      .where('school_id', '=', schoolId)
      .executeTakeFirst();
    return row === undefined ? null : toPdf(row);
  }

  async savePdf(pdf: LunchMenuPdf): Promise<void> {
    const row = {
      school_id: pdf.schoolId,
      file_name: pdf.fileName,
      size: pdf.size,
      uploaded_at: pdf.uploadedAt,
      key: pdf.key,
    };
    await this.db
      .insertInto('lunch_menu_pdfs')
      .values(row)
      .onConflict((oc) => oc.column('school_id').doUpdateSet(row))
      .execute();
  }

  async removePdf(schoolId: SchoolId): Promise<void> {
    await this.db.deleteFrom('lunch_menu_pdfs').where('school_id', '=', schoolId).execute();
  }
}
