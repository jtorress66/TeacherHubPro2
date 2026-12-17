import type { Kysely } from 'kysely';
import type { ClassId, FamilyCard, FamilyCardId, SchoolId } from '@thp/domain';
import type { FamilyCardRepository } from '@thp/ports';
import { familyCardMapper } from '../mappers/family-card-mapper.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresFamilyCardRepository implements FamilyCardRepository {
  constructor(private readonly db: Kysely<Database>) {}

  private select(schoolId: SchoolId) {
    return this.db.selectFrom('family_cards').selectAll().where('school_id', '=', schoolId);
  }

  async findById(schoolId: SchoolId, id: FamilyCardId): Promise<FamilyCard | null> {
    const row = await this.select(schoolId).where('id', '=', id).executeTakeFirst();
    return row === undefined ? null : familyCardMapper.fromRow(row);
  }

  async findByIds(
    schoolId: SchoolId,
    ids: readonly FamilyCardId[],
  ): Promise<readonly FamilyCard[]> {
    if (ids.length === 0) return [];
    const rows = await this.select(schoolId).where('id', 'in', ids).execute();
    return rows.map(familyCardMapper.fromRow);
  }

  async findByStandard(
    schoolId: SchoolId,
    classId: ClassId,
    standard: string,
  ): Promise<FamilyCard | null> {
    const row = await this.select(schoolId)
      .where('class_id', '=', classId)
      .where('standard', '=', standard)
      .executeTakeFirst();
    return row === undefined ? null : familyCardMapper.fromRow(row);
  }

  save(card: FamilyCard): Promise<void> {
    return upsert(this.db, 'family_cards', familyCardMapper.toRow(card));
  }

  async listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly FamilyCard[]> {
    const rows = await this.select(schoolId)
      .where('class_id', '=', classId)
      .orderBy('updated_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(familyCardMapper.fromRow);
  }
}
