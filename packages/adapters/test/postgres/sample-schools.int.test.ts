import { afterAll, beforeEach, describe } from 'vitest';
import { sampleSchoolRepositoryContract } from '@thp/testing';
import { createPostgresRepositories } from '../../src/postgres/index.ts';
import { connect, parentsFor, resetWith } from './test-db.ts';

const db = connect();
const repos = createPostgresRepositories(db);
afterAll(() => db.destroy());

describe('with schools', () => {
  beforeEach(() => resetWith(db, parentsFor.school));
  sampleSchoolRepositoryContract('PostgresSampleSchoolRepository', () => repos.sampleSchools);
});
