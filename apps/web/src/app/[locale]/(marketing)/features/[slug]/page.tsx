import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createTranslator } from '@thp/i18n';
import { Faq, Points, TrialCta } from '../../../../../components/marketing-sections.tsx';
import { MarketingShell } from '../../../../../components/marketing-shell.tsx';
import { MorningDemo } from '../../../../../components/morning-demo.tsx';
import { TourWalkthrough } from '../../../../../components/tour-walkthrough.tsx';
import {
  featurePage,
  featurePoints,
  featureQuestions,
} from '../../../../../server/feature-pages.ts';
import { marketingMetadata } from '../../../../../server/marketing-metadata.ts';
import { featureSlugs, isFeatureSlug } from '../../../../../server/marketing-pages.ts';
import { morningText } from '../../../../../server/morning-text.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';
import '../../morning.css';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return featureSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  if (!isFeatureSlug(slug)) return {};
  return marketingMetadata(
    await localeFrom(props),
    `/features/${slug}`,
    `marketing.features.${slug}.metaTitle`,
    `marketing.features.${slug}.metaDescription`,
  );
}

/**
 * One feature, complete: what it promises, its narrated video, how it works screen by screen,
 * what you get, the questions teachers ask, and where to go next.
 */
export default async function FeaturePage(props: Props) {
  const locale = await localeFrom(props);
  const { slug } = await props.params;
  if (!isFeatureSlug(slug)) notFound();
  const t = createTranslator(locale);
  const page = featurePage(slug);
  const title = t(`marketing.features.${slug}.title`);
  return (
    <MarketingShell locale={locale} path={`/features/${slug}`}>
      <p className="m-breadcrumb">
        <Link href={`/${locale}/features`}>← {t('marketing.featuresPage.allFeatures')}</Link>
      </p>
      <section className="m-section m-intro">
        <p className="m-position">
          {page.headline === undefined ? t(`positioning.${page.position}Title`) : title}
        </p>
        <h1>{page.headline === undefined ? title : t(page.headline)}</h1>
        <p className="tagline">{t(`marketing.features.${slug}.intro`)}</p>
        <p>
          <Link href={`/${locale}/signup`} className="button accent large">
            {t('marketing.nav.startTrial')}
          </Link>{' '}
          <Link href={`/${locale}/try`} className="button large secondary">
            {t('sampleSchool.tryButton')}
          </Link>
        </p>
      </section>

      {slug === 'command-center' ? (
        <section className="m-section" aria-labelledby="morning">
          <h2 id="morning">{t('morning.title')}</h2>
          <p className="tagline">{t('morning.intro')}</p>
          <MorningDemo text={morningText(locale)} />
        </section>
      ) : null}

      <TourWalkthrough locale={locale} chapters={page.chapters} steps={page.steps} />

      <section className="m-section" aria-labelledby="feature-points">
        <h2 id="feature-points">{t('marketing.featuresPage.pointsTitle')}</h2>
        <Points
          items={featurePoints.map((n) => ({
            title: t(`marketing.features.${slug}.p${n}Title`),
            text: t(`marketing.features.${slug}.p${n}Text`),
            art: page.art[Number(n) - 1] ?? 'check',
          }))}
        />
      </section>

      <Faq
        title={t('marketing.featuresPage.faqTitle')}
        items={featureQuestions.map((n) => ({
          q: t(`marketing.features.${slug}.faq${n}Q`),
          a: t(`marketing.features.${slug}.faq${n}A`),
        }))}
      />

      <section className="m-section" aria-labelledby="feature-related">
        <h2 id="feature-related">{t('marketing.featuresPage.relatedTitle')}</h2>
        <ul className="m-grid feature-related">
          {page.related.map((other) => (
            <li key={other} className="card m-card">
              <h3>
                <Link href={`/${locale}/features/${other}`}>
                  {t(`marketing.features.${other}.title`)}
                </Link>
              </h3>
              <p>{t(`marketing.features.${other}.description`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <TrialCta locale={locale} />
    </MarketingShell>
  );
}
