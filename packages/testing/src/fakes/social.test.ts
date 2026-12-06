import { socialPostRepositoryContract } from '../contracts/social.contract.ts';
import { InMemorySocialPostRepository } from './social.ts';

socialPostRepositoryContract('InMemorySocialPostRepository', () =>
  Promise.resolve(new InMemorySocialPostRepository()),
);
