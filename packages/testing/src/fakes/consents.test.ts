import { consentRepositoryContract } from '../contracts/consents.contract.ts';
import { InMemoryConsentAnswerRepository, InMemoryConsentRequestRepository } from './consents.ts';

consentRepositoryContract('InMemoryConsentRequestRepository', () => {
  const answers = new InMemoryConsentAnswerRepository();
  return Promise.resolve({ requests: new InMemoryConsentRequestRepository(answers), answers });
});
