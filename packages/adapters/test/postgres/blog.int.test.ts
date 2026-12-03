import { afterAll } from 'vitest';
import { blogPostRepositoryContract } from '@thp/testing';
import { PostgresBlogPostRepository } from '../../src/postgres/repositories/postgres-blog.ts';
import { connect, truncateAll } from './test-db.ts';

const db = connect();
afterAll(() => db.destroy());

blogPostRepositoryContract('PostgresBlogPostRepository', async () => {
  await truncateAll(db);
  return new PostgresBlogPostRepository(db);
});
