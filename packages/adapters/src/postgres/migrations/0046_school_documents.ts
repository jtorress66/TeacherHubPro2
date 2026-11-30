import { sql, type Kysely } from 'kysely';

/** Files a school posts for families, and the files families send back. Bytes are in stored_files. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('school_documents')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id').onDelete('cascade'))
    .addColumn('class_id', 'text', (c) => c.references('classes.id').onDelete('cascade'))
    .addColumn('author_id', 'text', (c) => c.notNull())
    .addColumn('title', 'text', (c) => c.notNull())
    .addColumn('file_name', 'text', (c) => c.notNull())
    .addColumn('content_type', 'text', (c) => c.notNull())
    .addColumn('size', 'integer', (c) => c.notNull())
    .addColumn('key', 'text', (c) => c.notNull())
    .addColumn('must_return', 'boolean', (c) => c.notNull())
    .addColumn('posted_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('school_documents_school')
    .on('school_documents')
    .columns(['school_id', 'posted_at'])
    .execute();

  await db.schema
    .createTable('returned_forms')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id').onDelete('cascade'))
    .addColumn('document_id', 'text', (c) =>
      c.notNull().references('school_documents.id').onDelete('cascade'),
    )
    .addColumn('student_id', 'text', (c) =>
      c.notNull().references('students.id').onDelete('cascade'),
    )
    .addColumn('file_name', 'text', (c) => c.notNull())
    .addColumn('content_type', 'text', (c) => c.notNull())
    .addColumn('size', 'integer', (c) => c.notNull())
    .addColumn('key', 'text', (c) => c.notNull())
    .addColumn('status', 'text', (c) =>
      c.notNull().check(sql`status IN ('received', 'approved', 'changes_requested')`),
    )
    .addColumn('note', 'text')
    .addColumn('uploaded_at', 'timestamptz', (c) => c.notNull())
    .addColumn('reviewed_at', 'timestamptz')
    .addColumn('reviewed_by', 'text')
    .execute();
  await db.schema
    .createIndex('returned_forms_document')
    .on('returned_forms')
    .columns(['school_id', 'document_id'])
    .execute();
  await db.schema
    .createIndex('returned_forms_student')
    .on('returned_forms')
    .columns(['school_id', 'student_id'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('returned_forms').execute();
  await db.schema.dropTable('school_documents').execute();
}
