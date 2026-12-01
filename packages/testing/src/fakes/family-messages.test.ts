import { familyMessageRepositoryContract } from '../contracts/family-messages.contract.ts';
import { InMemoryFamilyMessageRepository } from './family-messages.ts';

familyMessageRepositoryContract(
  'InMemoryFamilyMessageRepository',
  () => new InMemoryFamilyMessageRepository(),
);
