import Link from 'next/link';
import { pilotGoalKinds } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { tourImage, tourScreens } from '../server/demo-tour.ts';
import { caseStudyPath } from '../server/marketing-pages.ts';
import { leaderPriorities, schoolDocuments } from '../server/school-leaders.ts';
import { DemoRequestForm } from './demo-request-form.tsx';
import { PriorityExplorer } from './priority-explorer.tsx';
import { SchoolCalculator } from './school-calculator.tsx';

// The sections of the two pages for school leaders: /use-cases/schools says why, /enterprise how.

const { width, height } = tourScreens.desktop;

/** The school page's opening: the promise beside the real dashboard for leaders. */
export function LeadersIntro({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section m-intro leaders-intro">
      <div>
        <p className="m-position">{t('marketing.enterprisePage.title')}</p>
        <h1>{t('schoolLeaders.headline')}</h1>
        <p className="tagline">{t('schoolLeaders.intro')}</p>
        <p className="leaders-actions">
          <Link href={`/${locale}/enterprise#demo`} className="button accent large">
            {t('schoolLeaders.demoCta')}
          </Link>
          <a href="#calculator" className="button large secondary">
            {t('schoolLeaders.calcCta')}
          </a>
        </p>
      </div>
      <img
        src={tourImage(locale, 'schoolLearning')}
        alt={t('demo.steps.schoolLearning.alt')}
        width={width}
        height={height}
        fetchPriority="high"
      />
    </section>
  );
}

export function LeadersPriorities({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section" aria-labelledby="priorities-heading">
      <h2 id="priorities-heading">{t('schoolLeaders.prioTitle')}</h2>
      <p className="tagline">{t('schoolLeaders.prioIntro')}</p>
      <PriorityExplorer
        label={t('schoolLeaders.prioLabel')}
        priorities={leaderPriorities(locale)}
        width={width}
        height={height}
      />
      <p className="hint">{t('demo.madeUp')}</p>
    </section>
  );
}

export function LeadersCalculator({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section" id="calculator" aria-labelledby="calculator-heading">
      <h2 id="calculator-heading">{t('schoolLeaders.calcTitle')}</h2>
      <p className="tagline">{t('schoolLeaders.calcIntro')}</p>
      <SchoolCalculator locale={locale} caseStudy={caseStudyPath} />
    </section>
  );
}

const steps = ['1', '2', '3', '4'] as const;

/** From the first conversation to the whole school, in four steps. */
export function SchoolStart({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section" aria-labelledby="start-heading">
      <h2 id="start-heading">{t('schoolLeaders.startTitle')}</h2>
      <p className="tagline">{t('schoolLeaders.startIntro')}</p>
      <ol className="m-grid m-grid-4 m-steps">
        {steps.map((n) => (
          <li key={n} className="card m-card">
            <span className="m-step">{n}</span>
            <h3>{t(`schoolLeaders.step${n}Title`)}</h3>
            <p>{t(`schoolLeaders.step${n}Text`)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** What a pilot can aim for and how each goal is measured, in the app's own words. */
export function PilotMeasures({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section" aria-labelledby="measures-heading">
      <h2 id="measures-heading">{t('schoolLeaders.measureTitle')}</h2>
      <p className="tagline">{t('schoolLeaders.measureIntro')}</p>
      <dl className="card pilot-measures">
        {pilotGoalKinds.map((kind) => (
          <div key={kind}>
            <dt>{t(`skills.pilotGoal_${kind}`)}</dt>
            <dd>{t(`skills.pilotGoalHow_${kind}`)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Everything the people who review contracts will ask for, in one place. */
export function SchoolDocuments({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section" id="documents" aria-labelledby="documents-heading">
      <h2 id="documents-heading">{t('schoolLeaders.docsTitle')}</h2>
      <p className="tagline">{t('schoolLeaders.docsIntro')}</p>
      <ul className="m-grid m-grid-4 school-documents">
        {schoolDocuments(locale).map(({ href, title, text, pdf }) => (
          <li key={href} className="card m-card">
            <h3>
              {pdf ? (
                <a href={href} hrefLang="en" type="application/pdf">
                  {title}
                </a>
              ) : (
                <Link href={href}>{title}</Link>
              )}
            </h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
      <p className="school-agreement">{t('schoolLeaders.agreement')}</p>
    </section>
  );
}

export function SchoolDemo({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section school-demo" id="demo" aria-labelledby="demo-heading">
      <h2 id="demo-heading">{t('schoolLeaders.formTitle')}</h2>
      <p className="tagline">{t('schoolLeaders.formIntro')}</p>
      <DemoRequestForm locale={locale} />
    </section>
  );
}
