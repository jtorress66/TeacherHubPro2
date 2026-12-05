import {
  aSearchPerformance,
  FixedPageSpeed,
  FixedSearchSource,
  FixedSiteReader,
  InMemorySeoReportRepository,
  InMemorySiteAuditRepository,
  somePageFacts,
} from './seo.ts';
import {
  pageSpeedSourceContract,
  searchPerformanceSourceContract,
  seoReportRepositoryContract,
  siteAuditRepositoryContract,
  siteReaderContract,
} from '../contracts/seo.contract.ts';

seoReportRepositoryContract('InMemorySeoReportRepository', () =>
  Promise.resolve(new InMemorySeoReportRepository()),
);

searchPerformanceSourceContract(
  'FixedSearchSource',
  () => new FixedSearchSource('google', { ok: true, value: aSearchPerformance() }),
  () => new FixedSearchSource('google', { ok: false, error: 'unauthorized' }),
);

siteAuditRepositoryContract('InMemorySiteAuditRepository', () =>
  Promise.resolve(new InMemorySiteAuditRepository()),
);

siteReaderContract(
  'FixedSiteReader',
  () => new FixedSiteReader([{ ok: true, value: somePageFacts() }]),
  'https://teacherhubpro.com/en/gone',
);

pageSpeedSourceContract(
  'FixedPageSpeed',
  () => new FixedPageSpeed(),
  () => new FixedPageSpeed({ ok: false, error: 'unauthorized' }),
);
