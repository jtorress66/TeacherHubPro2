import type { Kysely } from 'kysely';
import {
  createStudentContacts,
  type EmergencyContact,
  type GuardianContact,
  type SchoolId,
  type StudentContacts,
  type StudentId,
} from '@thp/domain';
import type { StudentContactsRepository } from '@thp/ports';
import { readJson, toJson } from '../mappers/columns.ts';
import type { Database, StudentContactsTable } from '../schema.ts';

type Row = Omit<StudentContactsTable, 'guardians' | 'emergency'> & {
  guardians: unknown;
  emergency: unknown;
};

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const records = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? (value as Record<string, unknown>[]) : [];

/** Reads a row back through the same checks a form goes through, so a bad row fails loudly. */
function toContacts(row: Row): StudentContacts {
  const made = createStudentContacts({
    schoolId: row.school_id as SchoolId,
    studentId: row.student_id as StudentId,
    form: {
      guardians: records(readJson(row.guardians)).map((g) => ({
        name: text(g.name),
        relationship: text(g.relationship),
        email: text(g.email),
        cellPhone: text(g.cellPhone),
        workPhone: text(g.workPhone),
        canPickUp: g.canPickUp === true,
      })),
      emergency: records(readJson(row.emergency)).map((e) => ({
        name: text(e.name),
        relationship: text(e.relationship),
        phone: text(e.phone),
      })),
    },
    updatedAt: row.updated_at,
  });
  if (!made.ok) throw new Error(`student_contacts: invalid ${made.error.field}`);
  return made.value;
}

export class PostgresStudentContactsRepository implements StudentContactsRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async find(schoolId: SchoolId, studentId: StudentId): Promise<StudentContacts | null> {
    const row = await this.db
      .selectFrom('student_contacts')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('student_id', '=', studentId)
      .executeTakeFirst();
    return row === undefined ? null : toContacts(row);
  }

  async findMany(
    schoolId: SchoolId,
    studentIds: readonly StudentId[],
  ): Promise<readonly StudentContacts[]> {
    if (studentIds.length === 0) return [];
    const rows = await this.db
      .selectFrom('student_contacts')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('student_id', 'in', studentIds)
      .execute();
    return rows.map(toContacts);
  }

  async save(contacts: StudentContacts): Promise<void> {
    const guardians: readonly GuardianContact[] = contacts.guardians;
    const emergency: readonly EmergencyContact[] = contacts.emergency;
    const row = {
      school_id: contacts.schoolId,
      student_id: contacts.studentId,
      guardians: toJson(guardians),
      emergency: toJson(emergency),
      updated_at: contacts.updatedAt,
    };
    await this.db
      .insertInto('student_contacts')
      .values(row)
      .onConflict((oc) =>
        oc.columns(['school_id', 'student_id']).doUpdateSet({
          guardians: row.guardians,
          emergency: row.emergency,
          updated_at: row.updated_at,
        }),
      )
      .execute();
  }

  async remove(schoolId: SchoolId, studentId: StudentId): Promise<void> {
    await this.db
      .deleteFrom('student_contacts')
      .where('school_id', '=', schoolId)
      .where('student_id', '=', studentId)
      .execute();
  }
}
