import {
  returnedFormRepositoryContract,
  schoolDocumentRepositoryContract,
} from '../contracts/school-documents.contract.ts';
import {
  InMemoryReturnedFormRepository,
  InMemorySchoolDocumentRepository,
} from './school-documents.ts';

schoolDocumentRepositoryContract(
  'InMemorySchoolDocumentRepository',
  () => new InMemorySchoolDocumentRepository(),
);
returnedFormRepositoryContract('InMemoryReturnedFormRepository', () =>
  Promise.resolve(new InMemoryReturnedFormRepository()),
);
