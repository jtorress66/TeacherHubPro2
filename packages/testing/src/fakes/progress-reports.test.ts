import { progressReportRepositoryContract } from '../contracts/progress-reports.contract.ts';
import { InMemoryProgressReportRepository } from './progress-reports.ts';

progressReportRepositoryContract('InMemoryProgressReportRepository', () =>
  Promise.resolve(new InMemoryProgressReportRepository()),
);
