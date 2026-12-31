import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  HomeIntro,
  HomePace,
  HomeReading,
  HomeRecords,
  HomeWeekSection,
} from '../../../../../components/home-learning.tsx';
import type { ArtName } from '../../../../../components/marketing-art.tsx';
import { Faq, PageIntro, Points, TrialCta } from '../../../../../components/marketing-sections.tsx';
import { MarketingShell } from '../../../../../components/marketing-shell.tsx';
import {
  LeadersCalculator,
  LeadersIntro,
  LeadersPriorities,
} from '../../../../../components/school-leaders.tsx';
import { TourWalkthrough } from '../../../../../components/tour-walkthrough.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { stepsOf } from '../../../../../server/feature-pages.ts';
import { homeReading } from '../../../../../server/home-learning.ts';
import { marketingMetadata } from '../../../../../server/marketing-metadata.ts';
import {
  isUseCaseSlug,
  showsCourses,
  useCaseSlugs,
} from '../../../../../server/marketing-pages.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';
import '../../home-learning.css';
import '../../schools.css';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return useCaseSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  if (!isUseCaseSlug(slug)) return {};
  return marketingMetadata(
    await localeFrom(props),
    `/use-cases/${slug}`,
    `marketing.useCases.${slug}.metaTitle`,
    `marketing.useCases.${slug}.metaDescription`,
  );
}

const needs = ['1', '2', '3'] as const;
const questions = ['1', '2', '3', '4'] as const;
const art: readonly ArtName[] = ['lesson_planner', 'assignments', 'families'];

/** The homeschool posts in the page's language, or in English while it has none. */
async function homePosts(locale: Locale) {
  const { listPublished } = getAppContainer().blog;
  const inLanguage = async (language: Locale) => {
    const lists = await Promise.all(
      (['resource', 'article'] as const).map((kind) =>
        listPublished.execute({ locale: language, kind }),
      ),
    );
    return homeReading(lists.flatMap((list) => (list.ok ? list.value : [])));
  };
  const own = await inLanguage(locale);
  return own.length > 0 || locale === 'en'
    ? { language: locale, items: own }
    : { language: 'en' as const, items: await inLanguage('en') };
}

/** One audience: what it needs, how the app helps, and the questions it asks. */
export default async function UseCasePage(props: Props) {
  const locale = await localeFrom(props);
  const { slug } = await props.params;
  if (!isUseCaseSlug(slug)) notFound();
  const t = createTranslator(locale);
  const hasCourses = showsCourses(slug);
  const atHome = slug === 'homeschool';
  const forLeaders = slug === 'schools';
  return (
    <MarketingShell locale={locale} path={`/use-cases/${slug}`}>
      <p className="m-breadcrumb">
        <Link href={`/${locale}/use-cases`}>← {t('marketing.useCasesPage.title')}</Link>
      </p>
      {atHome ? (
        <>
          <HomeIntro locale={locale} />
          <HomeWeekSection locale={locale} />
        </>
      ) : forLeaders ? (
        <>
          <LeadersIntro locale={locale} />
          <LeadersPriorities locale={locale} />
          <LeadersCalculator locale={locale} />
        </>
      ) : (
        <PageIntro
          title={t(`marketing.useCases.${slug}.title`)}
          intro={t(`marketing.useCases.${slug}.intro`)}
        />
      )}
      <section className="m-section">
        <Points
          {...(hasCourses ? { columns: 4 as const } : {})}
          items={[
            ...needs.map((n) => ({
              title: t(`marketing.useCases.${slug}.n${n}Title`),
              text: t(`marketing.useCases.${slug}.n${n}Text`),
              art: art[Number(n) - 1] ?? 'check',
            })),
            ...(hasCourses
              ? [
                  {
                    title: t('marketing.homeCourses.cardTitle'),
                    text: t('marketing.homeCourses.cardText'),
                    art: 'presentations' as const,
                  },
                ]
              : []),
          ]}
        />
      </section>
      {hasCourses ? (
        <TourWalkthrough
          locale={locale}
          chapters={['courses']}
          steps={stepsOf(['courses'])}
          heading={{
            title: t('marketing.homeCourses.title'),
            intro: t('marketing.homeCourses.intro'),
          }}
        />
      ) : null}
      {atHome ? (
        <>
          <HomePace locale={locale} />
          <HomeRecords locale={locale} />
          <HomeReading locale={locale} {...await homePosts(locale)} />
        </>
      ) : null}
      {forLeaders ? (
        <p className="m-section">
          <Link href={`/${locale}/enterprise`} className="button large secondary">
            {t('schoolLeaders.toStart')}
          </Link>
        </p>
      ) : null}
      <Faq
        title={t('marketing.useCasesPage.faqTitle')}
        items={[
          ...(hasCourses
            ? [{ q: t('marketing.homeCourses.faqQ'), a: t('marketing.homeCourses.faqA') }]
            : []),
          ...questions.map((n) => ({
            q: t(`marketing.useCases.${slug}.faq${n}Q`),
            a: t(`marketing.useCases.${slug}.faq${n}A`),
          })),
        ]}
      />
      <TrialCta locale={locale} />
    </MarketingShell>
  );
}
