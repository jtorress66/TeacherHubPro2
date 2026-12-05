import { aSearchPerformance, FixedSearchSource, InMemorySeoReportRepository } from './seo.ts';
import {
  searchPerformanceSourceContract,
  seoReportRepositoryContract,
} from '../contracts/seo.contract.ts';

seoReportRepositoryContract('InMemorySeoReportRepository', () =>
  Promise.resolve(new InMemorySeoReportRepository()),
);

searchPerformanceSourceContract(
  'FixedSearchSource',
  () => new FixedSearchSource('google', { ok: true, value: aSearchPerformance() }),
  () => new FixedSearchSource('google', { ok: false, error: 'unauthorized' }),
);
