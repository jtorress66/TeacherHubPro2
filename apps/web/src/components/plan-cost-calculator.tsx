'use client';

import { useState } from 'react';
import { maxTeachersForCost, planCatalog, planCostFor } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { dollars, planName } from '../server/plan-display.ts';

const examples = [1, 10, 25, 100] as const;

/** The plan for a number of teachers and what a year costs, from the plan catalog's prices. */
export function PlanCostCalculator({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [typed, setTyped] = useState('25');
  // An empty box is a missing number, not zero.
  const teachers = typed.trim() === '' ? Number.NaN : Number(typed);
  const cost = planCostFor(teachers);
  const count = new Intl.NumberFormat(locale).format(teachers);
  const minimum = planCatalog.school.minimumSeats;
  return (
    <div className="plan-cost">
      <form
        className="card"
        aria-label={t('pricingGuide.costTitle')}
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <div className="field">
          <label htmlFor="plan-cost-teachers">{t('pricingGuide.costTeachers')}</label>
          <input
            id="plan-cost-teachers"
            type="number"
            inputMode="numeric"
            min={1}
            max={maxTeachersForCost}
            step={1}
            value={typed}
            onChange={(event) => {
              setTyped(event.target.value);
            }}
          />
        </div>
        <div role="group" aria-labelledby="plan-cost-examples">
          <p className="hint" id="plan-cost-examples">
            {t('pricingGuide.costExamples')}
          </p>
          <div className="plan-cost-examples">
            {examples.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={teachers === n}
                onClick={() => {
                  setTyped(String(n));
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </form>

      <section
        className="card plan-cost-result"
        aria-labelledby="plan-cost-result"
        aria-live="polite"
      >
        <h3 id="plan-cost-result">{t('pricingGuide.costPlan')}</h3>
        {cost === null ? (
          <p>{t('pricingGuide.costMissing')}</p>
        ) : (
          <>
            <p className="plan-cost-name">{planName(cost.planId, locale)}</p>
            <dl data-testid="plan-cost">
              <div>
                <dt>
                  {t('pricingGuide.costYear')}
                  {teachers === 1 ? null : (
                    <small>
                      {t(
                        cost.planId === 'individual_yearly'
                          ? 'pricingGuide.costHowEach'
                          : 'pricingGuide.costHow',
                        {
                          teachers: count,
                          price: dollars(planCatalog[cost.planId].priceCents, locale),
                        },
                      )}
                    </small>
                  )}
                </dt>
                <dd className="plan-cost-main">{dollars(cost.yearCents, locale)}</dd>
              </div>
              {cost.paidMonthlyCents === null ? null : (
                <div>
                  <dt>{t('pricingGuide.costMonthly')}</dt>
                  <dd>{dollars(cost.paidMonthlyCents, locale)}</dd>
                </div>
              )}
            </dl>
            {teachers > 1 && teachers < minimum ? (
              <p>{t('pricingGuide.costFew', { min: minimum })}</p>
            ) : null}
          </>
        )}
        <p className="hint">{t('pricingGuide.costNote')}</p>
        <p>
          <a href={`/${locale}/use-cases/schools#calculator`}>{t('pricingGuide.costTime')}</a>
        </p>
      </section>
    </div>
  );
}
