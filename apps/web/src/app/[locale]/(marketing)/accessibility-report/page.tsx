import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { Markdown } from '../../../../components/markdown.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import { accessibilityReport } from '../../../../server/accessibility-report.ts';
import { marketingMetadata } from '../../../../server/marketing-metadata.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return marketingMetadata(
    await localeFrom(props),
    '/accessibility-report',
    'legal.accessibility.reportMetaTitle',
    'legal.accessibility.reportMetaDescription',
  );
}

/**
 * The full accessibility conformance report ("VPAT"), public so schools need not ask for it. It
 * is in English, as schools ask for it, and marked so for screen readers on the other languages'
 * pages (WCAG 3.1.2).
 */
export default async function AccessibilityReportPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const report = await accessibilityReport();
  return (
    <MarketingShell locale={locale} path="/accessibility-report">
      <article className="m-section m-legal">
        <p>
          <Link href={`/${locale}/accessibility`}>← {t('legal.accessibility.title')}</Link>
        </p>
        <p className="muted">{t('legal.accessibility.reportIntro')}</p>
        <div lang="en">
          <h1>{report.title}</h1>
          <Markdown source={report.body} locale={locale} variant="article" />
        </div>
      </article>
    </MarketingShell>
  );
}
