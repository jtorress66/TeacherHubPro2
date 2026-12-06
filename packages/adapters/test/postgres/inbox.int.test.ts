import { afterAll } from 'vitest';
import { inboxRepositoryContract } from '@thp/testing';
import { PostgresInboxRepository } from '../../src/postgres/repositories/postgres-inbox.ts';
import { connect, truncateAll } from './test-db.ts';

const db = connect();
afterAll(() => db.destroy());

inboxRepositoryContract('PostgresInboxRepository', async () => {
  await truncateAll(db);
  return new PostgresInboxRepository(db);
});
