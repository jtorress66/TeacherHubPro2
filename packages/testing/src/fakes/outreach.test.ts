import { outreachLetterRepositoryContract } from '../contracts/outreach.contract.ts';
import { InMemoryOutreachLetterRepository } from './outreach.ts';

outreachLetterRepositoryContract('InMemoryOutreachLetterRepository', () =>
  Promise.resolve(new InMemoryOutreachLetterRepository()),
);
