import { businessHealthRepositoryContract } from '../contracts/health.contract.ts';
import { InMemoryBusinessHealthRepository } from './health.ts';

businessHealthRepositoryContract('InMemoryBusinessHealthRepository', () =>
  Promise.resolve(new InMemoryBusinessHealthRepository()),
);
