import { afterAll } from 'vitest';
import { snippetFixRepositoryContract } from '@thp/testing';
import { PostgresSnippetFixRepository } from '../../src/postgres/repositories/postgres-snippet-fixes.ts';
import { connect, truncateAll } from './test-db.ts';

const db = connect();
afterAll(() => db.destroy());

snippetFixRepositoryContract('PostgresSnippetFixRepository', async () => {
  await truncateAll(db);
  return new PostgresSnippetFixRepository(db);
});
