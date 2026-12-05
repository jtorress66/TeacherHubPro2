import { afterAll } from 'vitest';
import { siteAuditRepositoryContract } from '@thp/testing';
import { PostgresSiteAuditRepository } from '../../src/postgres/repositories/postgres-site-audits.ts';
import { connect, truncateAll } from './test-db.ts';

const db = connect();
afterAll(() => db.destroy());

siteAuditRepositoryContract('PostgresSiteAuditRepository', async () => {
  await truncateAll(db);
  return new PostgresSiteAuditRepository(db);
});
