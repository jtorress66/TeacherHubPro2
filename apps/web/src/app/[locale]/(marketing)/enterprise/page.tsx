import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import type { ArtName } from '../../../../components/marketing-art.tsx';
import { Faq, PageIntro, PlanCards, Points } from '../../../../components/marketing-sections.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import {
  PilotMeasures,
  SchoolDemo,
  SchoolDocuments,
  SchoolStart,
} from '../../../../components/school-leaders.tsx';
import { TourWalkthrough } from '../../../../components/tour-walkthrough.tsx';
import { stepsOf } from '../../../../server/feature-pages.ts';
import { marketingMetadata } from '../../../../server/marketing-metadata.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';
import '../schools.css';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return marketingMetadata(
    await localeFrom(props),
    '/enterprise',
    'marketing.enterprisePage.metaTitle',
    'marketing.enterprisePage.metaDescription',
  );
}

const points = ['1', '2', '3', '4'] as const;
const art: readonly ArtName[] = ['schools', 'assignments', 'shield', 'gradebook'];
const questions = ['1', '2', '3', '4'] as const;

/** Schools and districts: admin pages, bulk import, privacy and per-teacher plans. */
export default async function EnterprisePage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  return (
    <MarketingShell locale={locale} path="/enterprise">
      <PageIntro
        above={t('positioning.name')}
        title={t('marketing.enterprisePage.title')}
        intro={t('marketing.enterprisePage.intro')}
      />
      <p className="m-section leaders-actions">
        <a href="#demo" className="button accent large">
          {t('schoolLeaders.demoCta')}
        </a>
        <a href="#documents" className="button large secondary">
          {t('schoolLeaders.docsTitle')}
        </a>
      </p>
      <section className="m-section">
        <Points
          columns={4}
          items={points.map((n) => ({
            title: t(`marketing.enterprisePage.p${n}Title`),
            text: t(`marketing.enterprisePage.p${n}Text`),
            art: art[Number(n) - 1] ?? 'check',
          }))}
        />
      </section>
      <SchoolStart locale={locale} />
      <PilotMeasures locale={locale} />
      <section className="m-section">
        <PlanCards locale={locale} full />
        <p className="m-actions">
          <Link href={`/${locale}/use-cases/schools`} className="button large secondary">
            {t('schoolLeaders.toWhy')}
          </Link>
        </p>
      </section>
      <SchoolDocuments locale={locale} />
      <SchoolDemo locale={locale} />
      <TourWalkthrough locale={locale} chapters={['schools']} steps={stepsOf(['schools'])} />
      <Faq
        title={t('marketing.enterprisePage.faqTitle')}
        items={questions.map((n) => ({
          q: t(`marketing.enterprisePage.faq${n}Q`),
          a: t(`marketing.enterprisePage.faq${n}A`),
        }))}
      />
    </MarketingShell>
  );
}
