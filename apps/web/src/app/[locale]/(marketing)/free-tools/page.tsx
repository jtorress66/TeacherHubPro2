import type { Metadata } from 'next';
import { createTranslator } from '@thp/i18n';
import { FreeToolCards } from '../../../../components/free-tool-cards.tsx';
import { FreeBand } from '../../../../components/reading.tsx';
import { Faq, PageIntro, TrialCta } from '../../../../components/marketing-sections.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import { marketingMetadata } from '../../../../server/marketing-metadata.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';
import '../blog/reading.css';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return marketingMetadata(
    await localeFrom(props),
    '/free-tools',
    'marketing.freeTools.metaTitle',
    'marketing.freeTools.metaDescription',
  );
}

/** The free tools anyone can use without an account. */
export default async function FreeToolsPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  return (
    <MarketingShell locale={locale} path="/free-tools">
      <PageIntro title={t('marketing.freeTools.title')} intro={t('marketing.freeTools.intro')} />
      <section className="m-section" aria-label={t('marketing.freeTools.title')}>
        <p className="notice">{t('marketing.freeTools.privacy')}</p>
        <FreeToolCards locale={locale} />
      </section>
      <FreeBand locale={locale} tools={false} />
      <Faq
        title={t('marketing.freeTools.faqTitle')}
        items={(['1', '2', '3', '4'] as const).map((n) => ({
          q: t(`marketing.freeTools.faq${n}Q`),
          a: t(`marketing.freeTools.faq${n}A`),
        }))}
      />
      <TrialCta locale={locale} />
    </MarketingShell>
  );
}
