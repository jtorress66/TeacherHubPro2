import { afterAll } from 'vitest';
import { seoReportRepositoryContract } from '@thp/testing';
import { PostgresSeoReportRepository } from '../../src/postgres/repositories/postgres-seo.ts';
import { connect, truncateAll } from './test-db.ts';

const db = connect();
afterAll(() => db.destroy());

seoReportRepositoryContract('PostgresSeoReportRepository', async () => {
  await truncateAll(db);
  return new PostgresSeoReportRepository(db);
});
