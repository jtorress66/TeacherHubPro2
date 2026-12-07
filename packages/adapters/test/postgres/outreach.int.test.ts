import { afterAll } from 'vitest';
import { outreachLetterRepositoryContract } from '@thp/testing';
import { PostgresOutreachLetterRepository } from '../../src/postgres/repositories/postgres-outreach.ts';
import { connect, truncateAll } from './test-db.ts';

const db = connect();
afterAll(() => db.destroy());

/** Letters belong to leads; the contract uses leads a, b, c and lead-1. */
async function withLeads() {
  for (const id of ['a', 'b', 'c', 'lead-1']) {
    await db
      .insertInto('leads')
      .values({
        id,
        name: 'Ana Ruiz',
        email: `${id}@school.edu`,
        organization: null,
        role: 'principal',
        phone: null,
        interest: 'school',
        source: 'contact',
        message: null,
        locale: 'es',
        page: null,
        score: 'high',
        status: 'new',
        received_at: new Date('2026-12-01T00:00:00Z'),
      })
      .execute();
  }
}

outreachLetterRepositoryContract('PostgresOutreachLetterRepository', async () => {
  await truncateAll(db);
  await withLeads();
  return new PostgresOutreachLetterRepository(db);
});
