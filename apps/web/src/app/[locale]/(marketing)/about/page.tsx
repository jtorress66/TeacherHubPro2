import type { Metadata } from 'next';
import { createTranslator } from '@thp/i18n';
import { TrialCta } from '../../../../components/marketing-sections.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import { aboutMessage, aboutSections, founderPhoto } from '../../../../server/about-page.ts';
import { marketingMetadata } from '../../../../server/marketing-metadata.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';
import './about.css';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return marketingMetadata(
    await localeFrom(props),
    '/about',
    'about.metaTitle',
    'about.metaDescription',
  );
}

/** Meet the Founder: the founder's full biography and personal message, in their own words. */
export default async function AboutPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  return (
    <MarketingShell locale={locale} path="/about">
      <section className="m-section about-intro">
        <img
          className="about-photo"
          src={founderPhoto.src}
          alt={t('about.photoAlt')}
          width={founderPhoto.width}
          height={founderPhoto.height}
        />
        <div>
          <h1>{t('about.title')}</h1>
          <p className="about-name">{t('about.name')}</p>
          <p className="about-role">{t('about.role')}</p>
          {locale === 'en' ? null : <p className="hint">{t('about.translatedNote')}</p>}
        </div>
      </section>

      <article className="m-section about-story">
        {aboutSections.map((section) => (
          <section key={section.id} aria-labelledby={`about-${section.id}`}>
            <h2 id={`about-${section.id}`}>{t(`about.${section.id}Title`)}</h2>
            {section.paragraphs.map((key) =>
              'emphasis' in section && section.emphasis === key ? (
                <p key={key} className="about-question">
                  <strong>{t(`about.${key}`)}</strong>
                </p>
              ) : (
                <p key={key}>{t(`about.${key}`)}</p>
              ),
            )}
          </section>
        ))}

        <section aria-labelledby="about-message">
          <h2 id="about-message">{t('about.messageTitle')}</h2>
          <figure className="about-message">
            <blockquote>
              {aboutMessage.map((key) => (
                <p key={key}>{t(`about.${key}`)}</p>
              ))}
            </blockquote>
            <figcaption>
              <strong>{t('about.name')}</strong>
              <span>{t('about.signatureRole')}</span>
              <span>{t('about.signatureTitle')}</span>
              <span>{t('about.signaturePlace')}</span>
            </figcaption>
          </figure>
          <p className="about-motto">{t('about.motto')}</p>
        </section>
      </article>

      <TrialCta locale={locale} />
    </MarketingShell>
  );
}
