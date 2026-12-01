import { studentContactsRepositoryContract } from '../contracts/student-contacts.contract.ts';
import { InMemoryStudentContactsRepository } from './student-contacts.ts';

studentContactsRepositoryContract(
  'InMemoryStudentContactsRepository',
  () => new InMemoryStudentContactsRepository(),
);
