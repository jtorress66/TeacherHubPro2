import {
  admissionSettingsRepositoryContract,
  applicationRepositoryContract,
} from '../contracts/admissions.contract.ts';
import {
  InMemoryAdmissionSettingsRepository,
  InMemoryApplicationRepository,
} from './admissions.ts';

admissionSettingsRepositoryContract(
  'InMemoryAdmissionSettingsRepository',
  () => new InMemoryAdmissionSettingsRepository(),
);
applicationRepositoryContract(
  'InMemoryApplicationRepository',
  () => new InMemoryApplicationRepository(),
);
