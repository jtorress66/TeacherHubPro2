import { afterAll } from 'vitest';
import { socialPostRepositoryContract } from '@thp/testing';
import { PostgresSocialPostRepository } from '../../src/postgres/repositories/postgres-social-posts.ts';
import { connect, truncateAll } from './test-db.ts';

const db = connect();
afterAll(() => db.destroy());

socialPostRepositoryContract('PostgresSocialPostRepository', async () => {
  await truncateAll(db);
  return new PostgresSocialPostRepository(db);
});
