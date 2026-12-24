import Link from 'next/link';
import type { SupportPlanView } from '@thp/application';
import type { StandardInfo } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { materialHref } from '../server/support-plan-links.ts';
import { SupportPlanFollowUp } from './support-plan-follow-up.tsx';

/**
 * An approved support plan, as the teacher saved it, with a link per material that opens a tool
 * they already have, filled in from the plan, and its follow-up: did it work?
 */
export function SupportPlanCard(props: {
  readonly locale: Locale;
  readonly view: SupportPlanView;
  readonly cls: { readonly subject: string | null; readonly grade: string | null };
  readonly timeZone: string;
  /** What the plan's standard says. */
  readonly standard: StandardInfo;
}) {
  const { locale, view } = props;
  const { plan } = view;
  const t = createTranslator(locale);
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: props.timeZone });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  return (
    <article
      id={`plan-${plan.id}`}
      className={`support-plan stack skill-${plan.level}`}
      data-testid="support-plan"
    >
      <h4 className="support-plan-head">
        <span className="level-badge">
          <span className="skill-swatch" aria-hidden="true" />
          {t(`skills.group_${plan.level}`)}
        </span>
      </h4>
      <p className="muted">
        {t('skills.planApproved', {
          date: day.format(plan.approvedAt),
          review: date.format(new Date(`${plan.reviewDate}T00:00:00Z`)),
          count: plan.students.length,
        })}
      </p>
      <dl className="support-plan-parts">
        <dt>{t('skills.planGoal')}</dt>
        <dd>{plan.goal}</dd>
        <dt>{t('skills.planStrategy')}</dt>
        <dd>{plan.strategy}</dd>
        <dt>{t('skills.planActivities')}</dt>
        <dd>
          <ol>
            {plan.activities.map((activity, index) => (
              <li key={index}>
                {t('skills.planActivityLine', { text: activity.text, minutes: activity.minutes })}
              </li>
            ))}
          </ol>
        </dd>
        {plan.supports.length === 0 ? (
          plan.level === 'demonstrated' ? null : (
            <>
              <dt>{t('skills.planSupportsOn')}</dt>
              <dd className="muted">{t('skills.planSupportsOnNone')}</dd>
            </>
          )
        ) : (
          <>
            <dt>{t('skills.planSupportsOn')}</dt>
            <dd>
              <ul className="plan-supports-on">
                {plan.supports.map(({ support, students }) => (
                  <li key={support}>
                    {t('skills.planSupportLine', {
                      support: t(`skills.support_${support}`),
                      names: students.map((id) => view.names[id] ?? '—').join(', '),
                    })}
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
        <dt>{t('skills.planCheck')}</dt>
        <dd>{plan.check}</dd>
      </dl>
      {plan.materials.length === 0 ? null : (
        <>
          <p className="hint">{t('skills.planMakeHint')}</p>
          <p className="button-row support-plan-materials">
            {plan.materials.map((material) => (
              <Link
                key={material}
                className="button secondary"
                href={materialHref(locale, plan, props.cls, material, props.standard)}
              >
                {t(`skills.planMake_${material}`)}
              </Link>
            ))}
          </p>
        </>
      )}
      <SupportPlanFollowUp locale={locale} view={view} timeZone={props.timeZone} />
    </article>
  );
}
