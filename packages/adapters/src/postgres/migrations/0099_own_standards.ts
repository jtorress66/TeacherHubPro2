import { sql, type Kysely } from 'kysely';

const subjects = [
  'math',
  'ela',
  'science',
  'social_studies',
  'spanish',
  'english_language',
  'art',
  'music',
  'physical_education',
  'technology',
  'other',
];
const quoted = (values: readonly string[]) => sql.raw(values.map((v) => `'${v}'`).join(', '));

const allowSubjects = async (db: Kysely<unknown>, values: readonly string[]) => {
  await sql`ALTER TABLE ai_generations DROP CONSTRAINT ai_generations_subject_check`.execute(db);
  await sql`ALTER TABLE ai_generations ADD CONSTRAINT ai_generations_subject_check CHECK (subject IN (${quoted(values)}))`.execute(
    db,
  );
};

/**
 * Curriculum frameworks, step 4.3B: a school's own list of standards, one per school and private
 * to it, with who confirmed that the school may use it. AI material can also be for Religion and
 * Health, which schools' own lists often cover.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('school_standards')
    .addColumn('school_id', 'text', (c) =>
      c.primaryKey().references('schools.id').onDelete('cascade'),
    )
    .addColumn('name', 'text', (c) => c.notNull())
    .addColumn('standards', 'jsonb', (c) => c.notNull())
    .addColumn('confirmed_by', 'text', (c) => c.notNull())
    .addColumn('confirmed_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await allowSubjects(db, [...subjects, 'religion', 'health']);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`UPDATE ai_generations SET subject = 'other' WHERE subject IN ('religion', 'health')`.execute(
    db,
  );
  await allowSubjects(db, subjects);
  await sql`UPDATE schools SET standards_list = 'common_core' WHERE standards_list = 'own'`.execute(
    db,
  );
  await db.schema.dropTable('school_standards').execute();
}
