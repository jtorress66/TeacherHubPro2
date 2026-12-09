import { schoolNamesContract } from '../contracts/school-names.contract.ts';
import { InMemorySchoolRepository } from './repositories.ts';
import { InMemorySampleSchoolRepository } from './sample-schools.ts';
import { InMemorySchoolNames } from './school-names.ts';

schoolNamesContract('InMemorySchoolNames', () => {
  const schools = new InMemorySchoolRepository();
  const sampleSchools = new InMemorySampleSchoolRepository();
  return Promise.resolve({
    names: new InMemorySchoolNames(schools, sampleSchools),
    schools,
    sampleSchools,
  });
});
