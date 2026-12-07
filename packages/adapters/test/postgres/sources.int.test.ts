import { afterAll } from 'vitest';
import { sourceStoreContract } from '@thp/testing';
import { PostgresSourceStore } from '../../src/postgres/repositories/postgres-sources.ts';
import { connect, parentsFor, resetWith, schoolA } from './test-db.ts';

const db = connect();
afterAll(() => db.destroy());

/** Sources belong to AI Assistant content; the contract uses gen-1, gen-2 and gen-3. */
async function withGenerations() {
  await resetWith(db, parentsFor.teacher);
  for (const id of ['gen-1', 'gen-2', 'gen-3']) {
    await db
      .insertInto('ai_generations')
      .values({
        id,
        school_id: schoolA,
        teacher_id: 'teacher-1',
        type: 'worksheet',
        subject: 'science',
        grade: '4',
        topic: 'Photosynthesis',
        language: 'en',
        content: 'Plants make food from sunlight.',
        created_at: new Date('2026-12-01T00:00:00Z'),
      })
      .execute();
  }
}

sourceStoreContract('PostgresSourceStore', async () => {
  await withGenerations();
  return new PostgresSourceStore(db);
});
