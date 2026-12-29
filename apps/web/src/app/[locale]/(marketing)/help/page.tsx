import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { Faq, PageIntro } from '../../../../components/marketing-sections.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import { marketingMetadata } from '../../../../server/marketing-metadata.ts';
import { filmedChapters } from '../../../../server/demo-tour.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return marketingMetadata(
    await localeFrom(props),
    '/help',
    'marketing.helpPage.metaTitle',
    'marketing.helpPage.metaDescription',
  );
}

const steps = ['1', '2', '3', '4'] as const;
const faqNumbers = ['1', '2', '3', '4'] as const;

/** Getting started, video tutorials for each part of the app, and common questions. */
export default async function HelpPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  return (
    <MarketingShell locale={locale} path="/help">
      <PageIntro title={t('marketing.helpPage.title')} intro={t('marketing.helpPage.intro')} />
      <section className="m-section" aria-labelledby="help-start">
        <h2 id="help-start">{t('marketing.helpPage.startTitle')}</h2>
        <ol className="m-numbered">
          {steps.map((n) => (
            <li key={n}>{t(`marketing.helpPage.step${n}`)}</li>
          ))}
        </ol>
        <p>
          <Link href={`/${locale}/signup`} className="button accent">
            {t('marketing.nav.startTrial')}
          </Link>
        </p>
      </section>
      <p className="m-section">
        <Link href={`/${locale}/help/games`} className="button secondary">
          {t('gamesGuide.helpLink')}
        </Link>
      </p>
      <section className="m-section" aria-labelledby="help-videos">
        <h2 id="help-videos">{t('marketing.helpPage.videosTitle')}</h2>
        <p>{t('marketing.helpPage.videosIntro')}</p>
        <ul className="m-video-list" data-testid="help-videos">
          {filmedChapters.map((chapter) => (
            <li key={chapter.id}>
              <Link href={`/${locale}/demo#${chapter.id}`}>
                {t(`demo.chapters.${chapter.id}.title`)}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Faq
        title={t('marketing.helpPage.faqTitle')}
        items={faqNumbers.map((n) => ({
          q: t(`marketing.helpPage.faq${n}Q`),
          a: t(`marketing.helpPage.faq${n}A`),
        }))}
      />
    </MarketingShell>
  );
}
