import { inboxRepositoryContract } from '../contracts/inbox.contract.ts';
import { InMemoryInboxRepository } from './inbox.ts';

inboxRepositoryContract('InMemoryInboxRepository', () =>
  Promise.resolve(new InMemoryInboxRepository()),
);
