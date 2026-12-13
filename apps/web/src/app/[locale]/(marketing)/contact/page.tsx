import type { Metadata } from 'next';
import { createTranslator } from '@thp/i18n';
import { ContactForm } from '../../../../components/contact-form.tsx';
import { PageIntro } from '../../../../components/marketing-sections.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import { toolFrom } from '../../../../server/connected-tools.ts';
import { marketingMetadata } from '../../../../server/marketing-metadata.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return marketingMetadata(
    await localeFrom(props),
    '/contact',
    'marketing.contactPage.metaTitle',
    'marketing.contactPage.metaDescription',
  );
}

export default async function ContactPage(
  props: LocaleParams & {
    readonly searchParams: Promise<{ tool?: string | string[]; pilot?: string | string[] }>;
  },
) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  // "Ask about Clever" and the like start the message; only tools we list are accepted.
  const query = await props.searchParams;
  const tool = toolFrom(query.tool);
  // "Request a school pilot" on the plans starts a school message.
  const pilot = query.pilot === '1';
  return (
    <MarketingShell locale={locale} path="/contact">
      <PageIntro
        title={t('marketing.contactPage.title')}
        intro={t('marketing.contactPage.intro')}
      />
      <section className="m-section">
        <ContactForm
          locale={locale}
          message={
            tool !== null
              ? t('connectedTools.requestMessage', {
                  tool: t(`connectedTools.tool.${tool}.name`),
                })
              : pilot
                ? t('marketing.contactPage.pilotMessage')
                : undefined
          }
        />
      </section>
    </MarketingShell>
  );
}
