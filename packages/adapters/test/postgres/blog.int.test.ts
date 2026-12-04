import { afterAll } from 'vitest';
import { blogPlanRepositoryContract, blogPostRepositoryContract } from '@thp/testing';
import {
  PostgresBlogPlanRepository,
  PostgresBlogPostRepository,
} from '../../src/postgres/repositories/postgres-blog.ts';
import { connect, truncateAll } from './test-db.ts';

const db = connect();
afterAll(() => db.destroy());

blogPostRepositoryContract('PostgresBlogPostRepository', async () => {
  await truncateAll(db);
  return new PostgresBlogPostRepository(db);
});

blogPlanRepositoryContract('PostgresBlogPlanRepository', async () => {
  await truncateAll(db);
  return new PostgresBlogPlanRepository(db);
});
