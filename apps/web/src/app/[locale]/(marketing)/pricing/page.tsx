import type { Metadata } from 'next';
import { trialDays } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { Faq, PageIntro, TrialCta } from '../../../../components/marketing-sections.tsx';
import {
  AiLimits,
  PlanComparison,
  PlanCost,
  PricePlans,
  StartingHelp,
} from '../../../../components/pricing-guide.tsx';
import { MarketplaceBadge } from '../../../../components/marketplace-badge.tsx';
import { StructuredData } from '../../../../components/site-facts.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import { marketingMetadata } from '../../../../server/marketing-metadata.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';
import './pricing.css';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return marketingMetadata(
    await localeFrom(props),
    '/pricing',
    'marketing.pricingPage.metaTitle',
    'marketing.pricingPage.metaDescription',
  );
}

const faqNumbers = ['1', '2', '3', '4', '5', '6'] as const;

/** Every plan with its catalog price, what a year costs, how the plans differ, and the help. */
export default async function PricingPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  return (
    <MarketingShell locale={locale} path="/pricing">
      <StructuredData locale={locale} />
      <PageIntro
        title={t('marketing.pricingPage.title')}
        intro={t('marketing.pricingPage.intro', { days: trialDays })}
      />
      <section className="m-section price-first">
        <PricePlans locale={locale} />
        <MarketplaceBadge locale={locale} />
      </section>
      <PlanCost locale={locale} />
      <PlanComparison locale={locale} />
      <AiLimits locale={locale} />
      <StartingHelp locale={locale} />
      <Faq
        title={t('marketing.pricingPage.faqTitle')}
        items={faqNumbers.map((n) => ({
          q: t(`marketing.pricingPage.faq${n}Q`),
          a: t(`marketing.pricingPage.faq${n}A`),
        }))}
      />
      <TrialCta locale={locale} />
    </MarketingShell>
  );
}
