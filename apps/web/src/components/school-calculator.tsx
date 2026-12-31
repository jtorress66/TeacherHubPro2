'use client';

import { useState } from 'react';
import {
  planCatalog,
  schoolImpact,
  schoolImpactExample,
  schoolImpactLimits,
  type SchoolImpactInput,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { planName } from '../server/plan-display.ts';

const fields = [
  { key: 'teachers', label: 'schoolLeaders.teachers', step: 1 },
  { key: 'hoursPerWeek', label: 'schoolLeaders.hours', step: 0.5 },
  { key: 'weeks', label: 'schoolLeaders.weeks', step: 1 },
  { key: 'hourValue', label: 'schoolLeaders.hourValue', step: 1 },
] as const satisfies readonly {
  readonly key: keyof SchoolImpactInput;
  readonly label: string;
  readonly step: number;
}[];

/** An empty box is a missing number, not zero. */
const numberIn = (text: string): number => (text.trim() === '' ? Number.NaN : Number(text));

/**
 * What the time might be worth to a school, beside the plan's real price. It opens with an
 * example, everything is worked out in the browser, and it says it is an estimate.
 */
export function SchoolCalculator(props: { readonly locale: Locale; readonly caseStudy: string }) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [typed, setTyped] = useState<Readonly<Record<keyof SchoolImpactInput, string>>>({
    teachers: String(schoolImpactExample.teachers),
    hoursPerWeek: String(schoolImpactExample.hoursPerWeek),
    weeks: String(schoolImpactExample.weeks),
    hourValue: String(schoolImpactExample.hourValue),
  });
  const input: SchoolImpactInput = {
    teachers: numberIn(typed.teachers),
    hoursPerWeek: numberIn(typed.hoursPerWeek),
    weeks: numberIn(typed.weeks),
    hourValue: numberIn(typed.hourValue),
  };
  const result = schoolImpact(input);
  const minimum = planCatalog.school.minimumSeats;
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const oneDecimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const dollars = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

  return (
    <div className="school-calculator">
      <form
        className="card"
        aria-label={t('schoolLeaders.calcTitle')}
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        {fields.map(({ key, label, step }) => (
          <div key={key} className="field">
            <label htmlFor={`impact-${key}`}>{t(label)}</label>
            <input
              id={`impact-${key}`}
              type="number"
              inputMode="decimal"
              min={key === 'teachers' ? minimum : 0}
              max={schoolImpactLimits[key]}
              step={step}
              value={typed[key]}
              aria-describedby={key === 'hoursPerWeek' ? 'impact-hours-hint' : undefined}
              onChange={(event) => {
                setTyped({ ...typed, [key]: event.target.value });
              }}
            />
            {key === 'hoursPerWeek' ? (
              <p className="hint" id="impact-hours-hint">
                {t('schoolLeaders.hoursHint')}{' '}
                <a href={props.caseStudy} hrefLang="en" type="application/pdf">
                  {t('schoolLeaders.caseLink')}
                </a>
              </p>
            ) : null}
          </div>
        ))}
      </form>

      <section className="card school-result" aria-labelledby="impact-result" aria-live="polite">
        <h3 id="impact-result">{t('schoolLeaders.resultTitle')}</h3>
        {result === null ? (
          <p>
            {input.teachers < minimum
              ? t('schoolLeaders.calcMin', { min: minimum })
              : t('schoolLeaders.calcMissing')}
          </p>
        ) : (
          <dl data-testid="impact-numbers">
            <div className="school-result-main">
              <dt>{t('schoolLeaders.resultHours')}</dt>
              <dd>{whole.format(result.hours)}</dd>
            </div>
            <div>
              <dt>{t('schoolLeaders.resultValue')}</dt>
              <dd>{dollars.format(result.valueCents / 100)}</dd>
            </div>
            <div>
              <dt>
                {t('schoolLeaders.resultCost')}
                <small>
                  {t('schoolLeaders.costHow', {
                    teachers: whole.format(input.teachers),
                    price: dollars.format(planCatalog[result.planId].priceCents / 100),
                    plan: planName(result.planId, locale),
                  })}
                </small>
              </dt>
              <dd>{dollars.format(result.costCents / 100)}</dd>
            </div>
            <div>
              <dt>{t('schoolLeaders.resultRatio')}</dt>
              <dd>{t('schoolLeaders.times', { n: oneDecimal.format(result.ratio) })}</dd>
            </div>
          </dl>
        )}
        <p className="school-note">{t('schoolLeaders.calcNote')}</p>
      </section>
    </div>
  );
}
