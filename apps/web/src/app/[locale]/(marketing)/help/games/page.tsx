import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { GuideSectionView, guideKey } from '../../../../../components/games-guide.tsx';
import { PageIntro } from '../../../../../components/marketing-sections.tsx';
import { MarketingShell } from '../../../../../components/marketing-shell.tsx';
import { guideSections } from '../../../../../server/games-guide.ts';
import { marketingMetadata } from '../../../../../server/marketing-metadata.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return marketingMetadata(
    await localeFrom(props),
    '/help/games',
    'gamesGuide.metaTitle',
    'gamesGuide.metaDescription',
  );
}

/** The games guide: how every part of the games works, step by step, for teachers and schools. */
export default async function GamesGuidePage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  return (
    <MarketingShell locale={locale} path="/help/games">
      <PageIntro title={t('gamesGuide.title')} intro={t('gamesGuide.intro')} />
      <p className="button-row">
        <Link className="button secondary" href={`/${locale}/help/games/summary`}>
          {t('gamesGuide.summaryLink')}
        </Link>
        <Link className="button secondary" href={`/${locale}/demo#games`}>
          {t('gamesGuide.watchTour')}
        </Link>
      </p>
      <nav className="m-section guide-contents" aria-labelledby="guide-contents">
        <h2 id="guide-contents">{t('gamesGuide.contents')}</h2>
        <ol>
          {guideSections.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`}>{t(guideKey(`${section.id}Title`))}</a>
            </li>
          ))}
        </ol>
      </nav>
      {guideSections.map((section) => (
        <GuideSectionView key={section.id} locale={locale} section={section} />
      ))}
    </MarketingShell>
  );
}
