import {
  aiSpendLedgerContract,
  businessBriefRepositoryContract,
} from '../contracts/business.contract.ts';
import { InMemoryAiSpendLedger, InMemoryBusinessBriefRepository } from './business.ts';

businessBriefRepositoryContract('InMemoryBusinessBriefRepository', () =>
  Promise.resolve(new InMemoryBusinessBriefRepository()),
);
aiSpendLedgerContract('InMemoryAiSpendLedger', () => Promise.resolve(new InMemoryAiSpendLedger()));
