import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { PrintButton } from '../../../../../../components/browser-helpers.tsx';
import { ModesTable } from '../../../../../../components/games-guide.tsx';
import { PageIntro } from '../../../../../../components/marketing-sections.tsx';
import { MarketingShell } from '../../../../../../components/marketing-shell.tsx';
import { marketingMetadata } from '../../../../../../server/marketing-metadata.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return marketingMetadata(
    await localeFrom(props),
    '/help/games/summary',
    'gamesGuide.summaryTitle',
    'gamesGuide.summaryIntro',
  );
}

const ways = ['way_own', 'way_live', 'way_homework'] as const;
const rules = ['rule1', 'rule2', 'rule3', 'rule4'] as const;

/** The games guide on one page, to print: three ways to play, the modes and the grade rules. */
export default async function GamesSummaryPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  return (
    <MarketingShell locale={locale} path="/help/games/summary">
      <PageIntro title={t('gamesGuide.summaryTitle')} intro={t('gamesGuide.summaryIntro')} />
      <p className="button-row no-print">
        <PrintButton locale={locale} />
        <Link className="button secondary" href={`/${locale}/help/games`}>
          {t('gamesGuide.summaryFull')}
        </Link>
      </p>
      <section className="m-section guide-summary" aria-labelledby="summary-ways">
        <h2 id="summary-ways">{t('gamesGuide.summaryWays')}</h2>
        <ul className="guide-list">
          {ways.map((key) => (
            <li key={key}>{t(`gamesGuide.${key}`)}</li>
          ))}
        </ul>
      </section>
      <section className="m-section guide-summary" aria-labelledby="summary-modes">
        <h2 id="summary-modes">{t('gamesGuide.summaryModes')}</h2>
        <ModesTable locale={locale} />
      </section>
      <section className="m-section guide-summary" aria-labelledby="summary-grades">
        <h2 id="summary-grades">{t('gamesGuide.summaryGrades')}</h2>
        <p>{t('gamesGuide.summaryGradesOff')}</p>
        <ul className="guide-list">
          {rules.map((key) => (
            <li key={key}>{t(`gamesGuide.${key}`)}</li>
          ))}
        </ul>
      </section>
    </MarketingShell>
  );
}
