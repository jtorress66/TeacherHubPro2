import Link from 'next/link';
import { trialDays } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { onRequest, tools } from '../server/connected-tools.ts';
import { tourImage, tourScreens, type TourStepId } from '../server/demo-tour.ts';
import { positions } from '../server/positioning.ts';
import { testimonialsFor } from '../server/testimonials.ts';
import { MarketingArt, type ArtName } from './marketing-art.tsx';
import { featureCards, type FeatureKey } from '../server/feature-cards.ts';

const check = (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

/** The trial facts under the hero's buttons. */
export function HeroFacts({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <ul className="hero-facts">
      <li>
        {check}
        {t('marketing.home.factTrial', { days: trialDays })}
      </li>
      <li>
        {check}
        {t('marketing.home.factNoCard')}
      </li>
      <li>
        {check}
        {t('marketing.home.factLanguages')}
      </li>
      <li>
        {check}
        {t('marketing.home.factSources')}
      </li>
    </ul>
  );
}

/** Above the headline: the AI is backed by trusted sources; leads to the section that says how. */
export function SourcesBadge({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <a href="#sources" className="hero-trust-badge">
      {check}
      <span>{t('marketing.landing.sourcesTitle')}</span>
      <span aria-hidden="true">→</span>
    </a>
  );
}

/** Where a teacher's day begins: the Command Center's real screen, and a morning to try. */
export function DayStart({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section day-start" aria-labelledby="day-start-heading">
      <div>
        <p className="home-eyebrow">{t('marketing.features.command-center.title')}</p>
        <h2 id="day-start-heading">{t('morning.headline')}</h2>
        <p className="tagline">{t('morning.homeText')}</p>
        <p>
          <Link href={`/${locale}/features/command-center#morning`} className="button large ghost">
            {t('morning.homeLink')}
          </Link>
        </p>
      </div>
      <img
        src={tourImage(locale, 'commandCenter')}
        alt={t('demo.steps.commandCenter.alt')}
        width={tourScreens.desktop.width}
        height={tourScreens.desktop.height}
        loading="lazy"
        decoding="async"
      />
    </section>
  );
}

/** The three things TeacherHubPro does, each shown with a real screen from the product tour. */
export const pillars: readonly {
  readonly id: 'plan' | 'teach' | 'grade';
  readonly shot: TourStepId;
  readonly features: readonly FeatureKey[];
}[] = [
  {
    id: 'plan',
    shot: 'prepReview',
    features: ['prep_agent', 'lesson_planner', 'courses', 'presentations', 'ai_assistant'],
  },
  {
    id: 'teach',
    shot: 'presentationLive',
    features: ['games', 'learning', 'attendance', 'command_center'],
  },
  {
    id: 'grade',
    shot: 'aiGrading',
    features: ['assignments', 'gradebook', 'families', 'schools'],
  },
];

/** The parts of the one connected system, each leading to the page that shows it for real. */
export function Positions({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <ul className="m-grid m-grid-3" data-testid="positions">
      {positions.map(({ id, art, href, page }) => (
        <li key={id} className="card m-card">
          <MarketingArt name={art} />
          <h3>{t(`positioning.${id}Title`)}</h3>
          <p>{t(`positioning.${id}Text`)}</p>
          <Link href={`/${locale}${href}`}>
            {t('marketing.featuresPage.learnMore', { feature: t(page) })}
          </Link>
        </li>
      ))}
    </ul>
  );
}

const pillarKeys = {
  plan: { title: 'marketing.landing.pillarPlanTitle', text: 'marketing.landing.pillarPlanText' },
  teach: { title: 'marketing.landing.pillarTeachTitle', text: 'marketing.landing.pillarTeachText' },
  grade: { title: 'marketing.landing.pillarGradeTitle', text: 'marketing.landing.pillarGradeText' },
} as const;

/** Plan & Create, Teach & Engage, Grade & Communicate: a screen, a sentence, and the features. */
export function FeaturePillars({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const hrefs = new Map(featureCards.map((card) => [card.key, card.href]));
  const screen = tourScreens.desktop;
  return (
    <ul className="pillars">
      {pillars.map((pillar) => (
        <li key={pillar.id} className="card pillar" data-testid={`pillar-${pillar.id}`}>
          <img
            className="pillar-shot"
            src={tourImage(locale, pillar.shot)}
            alt={t(`demo.steps.${pillar.shot}.alt`)}
            width={screen.width}
            height={screen.height}
            loading="lazy"
            decoding="async"
          />
          <h3>{t(pillarKeys[pillar.id].title)}</h3>
          <p>{t(pillarKeys[pillar.id].text)}</p>
          <ul className="pillar-features">
            {pillar.features.map((feature) => {
              return (
                <li key={feature}>
                  <Link href={`/${locale}${hrefs.get(feature) ?? '/features'}`}>
                    {t(`marketing.feature.${feature}.title`)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/** Every connected tool, from the same list as the Integrations page: ready, or on request. */
export function ToolGroups({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const name = (id: (typeof tools)[number]['id']) => t(`connectedTools.tool.${id}.name`);
  const ready = tools.filter((tool) => !onRequest.has(tool.id));
  const asked = tools.filter((tool) => onRequest.has(tool.id));
  return (
    <div className="tool-groups">
      <section className="tool-group" aria-labelledby="tools-ready">
        <h3 id="tools-ready">{t('marketing.home.toolsReady')}</h3>
        <ul>
          {ready.map((tool) => (
            <li key={tool.id}>{name(tool.id)}</li>
          ))}
        </ul>
      </section>
      <section className="tool-group on-request" aria-labelledby="tools-on-request">
        <h3 id="tools-on-request">{t('connectedTools.onRequest')}</h3>
        <p>{t('connectedTools.onRequestText')}</p>
        <ul>
          {asked.map((tool) => (
            <li key={tool.id}>{name(tool.id)}</li>
          ))}
        </ul>
      </section>
      <p className="tool-more">
        <Link href={`/${locale}/integrations`}>{t('marketing.footer.integrations')}</Link>
      </p>
    </div>
  );
}

const pathArt: readonly ArtName[] = ['ai_assistant', 'gradebook', 'check', 'families'];

/** The road every AI draft takes before families see it. */
export function ApprovalPath({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const steps = [
    ['marketing.home.pathStep1', 'marketing.home.pathText1'],
    ['marketing.home.pathStep2', 'marketing.home.pathText2'],
    ['marketing.home.pathStep3', 'marketing.home.pathText3'],
    ['marketing.home.pathStep4', 'marketing.home.pathText4'],
  ] as const;
  return (
    <ol className="approval-path">
      {steps.map(([title, text], i) => (
        <li key={title}>
          <MarketingArt name={pathArt[i] ?? 'check'} />
          <h3>{t(title)}</h3>
          <p>{t(text)}</p>
        </li>
      ))}
    </ol>
  );
}

/** Teachers' own approved words; the section is left out while there are none. */
export function Testimonials({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const shown = testimonialsFor(locale);
  if (shown.length === 0) return null;
  return (
    <section className="m-section" aria-labelledby="testimonials-heading">
      <h2 id="testimonials-heading">{t('marketing.landing.testimonialsTitle')}</h2>
      <ul className="m-grid testimonials">
        {shown.map((item) => (
          <li key={item.id} className="card m-card">
            <figure className="testimonial">
              <blockquote lang={item.lang}>
                <p>{item.quote}</p>
              </blockquote>
              <figcaption>
                <strong>{item.name}</strong>, {t('marketing.landing.teacherRole')}
                {item.translated ? (
                  <span className="hint">
                    {' · '}
                    {t(
                      item.from === 'es'
                        ? 'marketing.landing.translatedFromSpanish'
                        : 'marketing.landing.translatedNote',
                    )}
                  </span>
                ) : null}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
