import type { SupportPlanView } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';
import { linkFollowUpAction } from '../app/_lib/support-plan-actions.ts';
import { signedPoints } from '../server/follow-up-view.ts';
import { Hidden, Select } from './form-fields.tsx';
import { OutcomeForm } from './support-plan-forms.tsx';

/**
 * "Did it work?" on an approved plan: the linked follow-up check, each student's score when the
 * plan was approved beside their score on the check (confirmed grades only), and the teacher's
 * outcome. The teacher's own page, so students are named.
 */
export function SupportPlanFollowUp(props: {
  readonly locale: Locale;
  readonly view: SupportPlanView;
  readonly timeZone: string;
}) {
  const { locale, view } = props;
  const { plan, results } = view;
  const t = createTranslator(locale);
  const percent = (value: number | null) =>
    value === null ? null : t('skills.followUpPercent', { percent: value });
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: props.timeZone });
  return (
    <section className="support-plan-follow-up stack" aria-label={t('skills.followUpTitle')}>
      <h4>
        {t('skills.followUpTitle')}{' '}
        {view.reviewDue ? (
          <span className="badge priority-high">{t('skills.reviewDue')}</span>
        ) : null}
      </h4>
      {view.choices.length === 0 ? (
        <p className="hint">{t('skills.followUpNoChoices', { code: plan.standard })}</p>
      ) : (
        <form action={linkFollowUpAction} className="follow-up-link">
          <Hidden values={{ locale, classId: plan.classId, planId: plan.id }} />
          <Select
            id={`follow-up-${plan.id}`}
            name="assignmentId"
            label={t('skills.followUpCheck')}
            empty={t('skills.followUpNone')}
            options={view.choices.map((choice) => ({ id: choice.id, name: choice.title }))}
            defaultValue={plan.followUpAssignmentId}
          />
          <button type="submit" className="button secondary">
            {t('skills.followUpLink')}
          </button>
        </form>
      )}
      {view.choices.length === 0 ? null : <p className="hint">{t('skills.followUpHint')}</p>}
      {results === null ? null : (
        <>
          <table className="follow-up-table">
            <caption>{view.followUp?.title}</caption>
            <thead>
              <tr>
                <th scope="col">{t('skills.followUpStudent')}</th>
                <th scope="col">{t('skills.followUpBefore')}</th>
                <th scope="col">{t('skills.followUpAfter')}</th>
                <th scope="col">{t('skills.followUpChange')}</th>
              </tr>
            </thead>
            <tbody>
              {results.rows.map((row) => (
                <tr key={row.studentId} data-testid="follow-up-row">
                  <th scope="row">{view.names[row.studentId] ?? '—'}</th>
                  <td>
                    {row.before === null || row.beforeLevel === null ? (
                      <span className="muted">
                        {plan.baseline === null
                          ? t('skills.followUpNotRecorded')
                          : t('skills.followUpNoResult')}
                      </span>
                    ) : (
                      <>
                        {percent(row.before)}{' '}
                        <span className="muted">· {t(`skills.level_${row.beforeLevel}`)}</span>
                      </>
                    )}
                  </td>
                  <td>
                    {row.after === null || row.afterLevel === null ? (
                      <span className="muted">{t('skills.followUpNoResult')}</span>
                    ) : (
                      <>
                        {percent(row.after)}{' '}
                        <span className="muted">· {t(`skills.level_${row.afterLevel}`)}</span>
                      </>
                    )}
                  </td>
                  <td>
                    {row.change === null
                      ? '—'
                      : t('skills.followUpPoints', { change: signedPoints(locale, row.change) })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p data-testid="follow-up-summary">
            {t('skills.followUpMovedUp', {
              moved: results.movedUp,
              total: plan.students.length,
            })}
            {results.averageChange === null
              ? null
              : ` · ${t('skills.followUpAverage', { change: signedPoints(locale, results.averageChange) })}`}
          </p>
        </>
      )}
      {plan.outcome === null || plan.outcomeAt === null ? null : (
        <p className="notice" data-testid="plan-outcome">
          {t('skills.outcomeRecorded', {
            date: day.format(plan.outcomeAt),
            outcome: t(`skills.outcome_${plan.outcome}`),
          })}
          {plan.outcomeNote === null ? null : ` — ${plan.outcomeNote}`}
        </p>
      )}
      <OutcomeForm
        locale={locale}
        classId={plan.classId}
        planId={plan.id}
        outcome={plan.outcome}
        note={plan.outcomeNote}
      />
    </section>
  );
}
