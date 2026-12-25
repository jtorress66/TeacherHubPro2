import { standardsScheduleRepositoryContract } from '../contracts/standards-schedules.contract.ts';
import { InMemoryStandardsScheduleRepository } from './standards-schedules.ts';

standardsScheduleRepositoryContract('InMemory', () => new InMemoryStandardsScheduleRepository());
