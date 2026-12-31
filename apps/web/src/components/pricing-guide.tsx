import Link from 'next/link';
import { planCatalog, planIds } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  planName,
  planPriceParts,
  yearlyPerMonth,
  yearlySavingPercent,
} from '../server/plan-display.ts';
import { aiLimits, planColumns, planDifferences, sharedFeatures } from '../server/pricing-guide.ts';
import { PlanCostCalculator } from './plan-cost-calculator.tsx';

/** The four plans with their catalog prices, each with its next step. */
export function PricePlans({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <ul className="price-plans" aria-label={t('marketing.nav.pricing')}>
      {planIds.map((id) => {
        const best = id === 'individual_yearly';
        const plan = planCatalog[id];
        const { before, amount, after } = planPriceParts(id, locale);
        return (
          <li
            key={id}
            className={best ? 'card m-plan featured' : 'card m-plan'}
            data-testid={`plan-${id}`}
          >
            {best ? (
              <span className="m-plan-tag">
                {t('marketing.home.bestValue')} ·{' '}
                {t('marketing.home.save', { percent: yearlySavingPercent() })}
              </span>
            ) : null}
            <h2>{planName(id, locale)}</h2>
            <p className="price-amount">
              {before === '' ? null : <span>{before} </span>}
              <strong>{amount}</strong> <span>{after}</span>
            </p>
            {best ? <p className="hint">{yearlyPerMonth(locale)}</p> : null}
            {plan.unit === 'teacher' ? (
              <p className="hint">
                {t('marketing.pricingPage.minimum', { count: plan.minimumSeats })}
              </p>
            ) : null}
            <p className="price-action">
              {plan.unit === 'teacher' ? (
                <Link href={`/${locale}/contact?pilot=1`} className="button secondary">
                  {t('marketing.landing.pilotCta')}
                </Link>
              ) : (
                <Link
                  href={`/${locale}/signup`}
                  className={best ? 'button accent' : 'button secondary'}
                >
                  {t('marketing.pricingPage.start')}
                </Link>
              )}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function Check({ label }: { readonly label: string }) {
  return (
    <>
      <svg className="price-check" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
      <span className="visually-hidden">{label}</span>
    </>
  );
}

/**
 * The plans side by side. On a phone the rows stack and each cell names its plan, so the table
 * roles are written out: browsers drop them when a table's layout changes.
 */
export function PlanComparison({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const columns = planColumns(locale);
  const group = (title: string) => (
    <tr role="row" className="price-group">
      <th role="rowheader" scope="rowgroup" colSpan={columns.length + 1}>
        {title}
      </th>
    </tr>
  );
  return (
    <section className="m-section" aria-labelledby="compare-heading">
      <h2 id="compare-heading">{t('pricingGuide.compareTitle')}</h2>
      <p className="tagline">{t('pricingGuide.compareIntro')}</p>
      <table role="table" className="price-table card" aria-labelledby="compare-heading">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">
              <span className="visually-hidden">{t('pricingGuide.planLabel')}</span>
            </th>
            {columns.map((name) => (
              <th key={name} role="columnheader" scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {group(t('pricingGuide.differs'))}
          {planDifferences(locale).map((row) => (
            <tr key={row.title} role="row" className="price-differs">
              <th role="rowheader" scope="row">
                {row.title}
              </th>
              {row.cells.map((text, i) => (
                <td key={columns[i]} role="cell">
                  <b aria-hidden="true">{columns[i]}</b>
                  <span>{text}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tbody role="rowgroup">
          {group(t('pricingGuide.same'))}
          {sharedFeatures(locale).map((feature) => (
            <tr key={feature} role="row" className="price-same">
              <th role="rowheader" scope="row">
                {feature}
              </th>
              {columns.map((name) => (
                <td key={name} role="cell">
                  <Check label={t('pricingGuide.included')} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function AiLimits({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section" aria-labelledby="ai-limits-heading">
      <h2 id="ai-limits-heading">{t('pricingGuide.aiTitle')}</h2>
      <p className="tagline">{t('pricingGuide.aiIntro')}</p>
      <ul className="price-ai">
        {aiLimits(locale).map(({ name, values, text }) => (
          <li key={name} className="card">
            <h3>{name}</h3>
            {values.map((value) => (
              <p key={value} className="price-ai-value">
                {value}
              </p>
            ))}
            <p>{text}</p>
          </li>
        ))}
      </ul>
      <p className="price-note">{t('pricingGuide.aiNote')}</p>
    </section>
  );
}

export function PlanCost({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section" id="cost" aria-labelledby="cost-heading">
      <h2 id="cost-heading">{t('pricingGuide.costTitle')}</h2>
      <p className="tagline">{t('pricingGuide.costIntro')}</p>
      <PlanCostCalculator locale={locale} />
    </section>
  );
}

const help = [
  { id: 'sample', path: '/signup' },
  { id: 'videos', path: '/demo' },
  { id: 'guide', path: '/help' },
  { id: 'ed', path: null },
  { id: 'staff', path: '/enterprise#demo' },
  { id: 'write', path: '/contact' },
] as const;

/** Everything that helps someone get started, whichever plan they choose. */
export function StartingHelp({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section" aria-labelledby="help-heading">
      <h2 id="help-heading">{t('pricingGuide.helpTitle')}</h2>
      <p className="tagline">{t('pricingGuide.helpIntro')}</p>
      <ul className="price-help">
        {help.map(({ id, path }) => (
          <li key={id}>
            <h3>
              {path === null ? (
                t(`pricingGuide.${id}Title`)
              ) : (
                <Link href={`/${locale}${path}`}>{t(`pricingGuide.${id}Title`)}</Link>
              )}
            </h3>
            <p>{t(`pricingGuide.${id}Text`)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
