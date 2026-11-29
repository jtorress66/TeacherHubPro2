import { sampleSchoolRepositoryContract } from '../contracts/sample-schools.contract.ts';
import { InMemorySampleSchoolRepository } from './sample-schools.ts';

sampleSchoolRepositoryContract(
  'InMemorySampleSchoolRepository',
  () => new InMemorySampleSchoolRepository(),
);
