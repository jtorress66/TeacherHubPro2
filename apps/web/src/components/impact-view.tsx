import {
  minStudentsShown,
  pilotGoalKinds,
  savedMinutes,
  supportOutcomes,
  type ImpactContent,
  type LocalDate,
  type PilotMeasure,
  type TimeSaved,
  type TimeSavingAction,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { hoursAndMinutes } from '../server/follow-up-view.ts';
import { pilotChange, pilotValue } from '../server/pilot-view.ts';
import { PilotClasses, PilotMeasures } from './pilot-view.tsx';
import { TableScroll } from './table-scroll.tsx';

const dayFormat = (locale: Locale) => {
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' });
  return (value: LocalDate) => day.format(new Date(`${value}T12:00:00Z`));
};

/** Every measure before and during the period, with the change. Counts only. */
function ImpactMeasures(props: {
  readonly locale: Locale;
  readonly measures: readonly PilotMeasure[];
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  return (
    <>
      <TableScroll>
        <table className="roster pilot-measures" aria-labelledby="impact-results-heading">
          <thead>
            <tr>
              <th scope="col">{t('skills.impactMeasure')}</th>
              <th scope="col">{t('skills.pilotBefore')}</th>
              <th scope="col">{t('skills.impactDuring')}</th>
              <th scope="col">{t('skills.pilotChange')}</th>
            </tr>
          </thead>
          <tbody>
            {props.measures.map((m) => (
              <tr key={m.kind} data-testid={`impact-measure-${m.kind}`}>
                <th scope="row">{t(`skills.pilotGoal_${m.kind}`)}</th>
                <td>{pilotValue(m.kind, m.before, locale, t)}</td>
                <td>
                  <strong>{pilotValue(m.kind, m.after, locale, t)}</strong>
                </td>
                <td
                  className={
                    m.change === null || m.change === 0
                      ? undefined
                      : m.change > 0
                        ? 'pilot-up'
                        : 'pilot-down'
                  }
                >
                  {pilotChange(m.kind, m.change, locale, t)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="hint">{t('skills.pilotDash')}</p>
    </>
  );
}

/** The period's estimated time saved, always beside how it is counted. */
function ImpactTimeSaved(props: { readonly locale: Locale; readonly saved: TimeSaved }) {
  const t = createTranslator(props.locale);
  const { saved } = props;
  return (
    <section className="stack impact-time" aria-labelledby="impact-time-heading">
      <h3 id="impact-time-heading">{t('skills.impactTimeTitle')}</h3>
      <p className={saved.minutes === 0 ? 'muted' : 'impact-time-value'} data-testid="impact-time">
        {saved.minutes === 0
          ? t('skills.impactTimeNone')
          : saved.minutes < 60
            ? t('skills.timeSavedShort', { minutes: saved.minutes })
            : t('skills.timeSavedTotal', hoursAndMinutes(saved.minutes))}
      </p>
      <details>
        <summary>{t('skills.timeSavedHow')}</summary>
        <p className="hint">{t('skills.impactTimeMethod')}</p>
        <ul className="time-saved-method">
          {(Object.keys(savedMinutes) as TimeSavingAction[]).map((action) => (
            <li key={action}>
              {t(`skills.timeSaved_${action}`, {
                units: saved.items.find((item) => item.action === action)?.units ?? 0,
                minutes: savedMinutes[action].minutes,
              })}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

/**
 * The body of an impact report: results before and during, support plans with every outcome,
 * teacher approvals, time saved (an estimate, with its method), pilots, classes and limits.
 * The same on the school's page, the printable copy and the share link.
 */
export function ImpactReportBody(props: {
  readonly locale: Locale;
  readonly content: ImpactContent;
}) {
  const { locale, content } = props;
  const t = createTranslator(locale);
  const date = dayFormat(locale);
  const { support } = content;
  const recorded = supportOutcomes.reduce((sum, o) => sum + support.outcomes[o], 0);
  return (
    <>
      <section className="card stack" aria-labelledby="impact-results-heading">
        <h2 id="impact-results-heading">{t('skills.impactResultsTitle')}</h2>
        <p className="hint" data-testid="impact-periods">
          {t('skills.impactPeriods', {
            duringFrom: date(content.during.from),
            duringTo: date(content.during.to),
            beforeFrom: date(content.before.from),
            beforeTo: date(content.before.to),
          })}
        </p>
        <ImpactMeasures locale={locale} measures={content.measures} />
      </section>

      <section className="card stack" aria-labelledby="impact-support-heading">
        <h2 id="impact-support-heading">{t('skills.impactSupportTitle')}</h2>
        {support.approved === 0 ? (
          <p className="muted">{t('skills.impactSupportNone')}</p>
        ) : (
          <>
            <dl className="school-figures">
              <div>
                <dt>{t('skills.schoolImpactApproved')}</dt>
                <dd>{support.approved}</dd>
              </div>
              <div>
                <dt>{t('skills.schoolImpactChecked')}</dt>
                <dd>{support.checked}</dd>
              </div>
              <div>
                <dt>{t('skills.schoolImpactCompared')}</dt>
                <dd>{support.compared}</dd>
              </div>
            </dl>
            {support.movedUp === null || support.averageChange === null ? (
              <p className="hint">{t('skills.schoolImpactTooFew', { min: minStudentsShown })}</p>
            ) : (
              <p className="school-impact-result">
                {t('skills.schoolImpactMovedUp', {
                  count: support.movedUp,
                  total: support.compared,
                })}{' '}
                ·{' '}
                {support.averageChange < 0
                  ? t('skills.schoolImpactChangeDown', { points: -support.averageChange })
                  : t('skills.schoolImpactChangeUp', { points: support.averageChange })}
              </p>
            )}
            <h3>{t('skills.schoolImpactOutcomes')}</h3>
            <ul className="school-outcomes" data-testid="impact-outcomes">
              {supportOutcomes.map((outcome) => (
                <li key={outcome} className={`family-status school-outcome is-${outcome}`}>
                  {t(`skills.outcome_${outcome}`)}: {support.outcomes[outcome]}
                </li>
              ))}
              <li className="family-status school-outcome">
                {t('skills.followUpNotRecorded')}: {support.approved - recorded}
              </li>
            </ul>
            <p className="hint">{t('skills.impactSupportHonest')}</p>
          </>
        )}
      </section>

      <section className="card stack" aria-labelledby="impact-approvals-heading">
        <h2 id="impact-approvals-heading">{t('skills.impactApprovalsTitle')}</h2>
        <p>{t('skills.impactApprovalsRule')}</p>
        {content.approvals.length === 0 ? (
          <p className="muted">{t('skills.impactApprovalsNone')}</p>
        ) : (
          <TableScroll>
            <table className="roster" aria-labelledby="impact-approvals-heading">
              <thead>
                <tr>
                  <th scope="col">{t('skills.impactApprovalsKind')}</th>
                  <th scope="col">{t('skills.impactApprovalsCount')}</th>
                </tr>
              </thead>
              <tbody>
                {content.approvals.map((a) => (
                  <tr key={a.action}>
                    <th scope="row">{t(`approvals.type_${a.action}`)}</th>
                    <td>{a.approvals}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
        <ImpactTimeSaved locale={locale} saved={content.timeSaved} />
      </section>

      {content.pilots.length === 0 ? null : (
        <section className="card stack" aria-labelledby="impact-pilots-heading">
          <h2 id="impact-pilots-heading">{t('skills.impactPilotsTitle')}</h2>
          {content.pilots.map((pilot, index) => (
            <article
              key={`${pilot.name}-${pilot.endDate}`}
              className="stack impact-pilot"
              aria-labelledby={`impact-pilot-${String(index)}`}
            >
              <h3 id={`impact-pilot-${String(index)}`}>{pilot.name}</h3>
              <p className="hint">
                {t('skills.pilotDates', { from: date(pilot.startDate), to: date(pilot.endDate) })}
              </p>
              <PilotMeasures
                locale={locale}
                measures={pilot.measures}
                finished
                labelledBy={`impact-pilot-${String(index)}`}
              />
              <h4>{t('skills.pilotLesson')}</h4>
              <p className={pilot.lesson === null ? 'muted' : 'pilot-lesson'}>
                {pilot.lesson ?? t('skills.pilotLessonEmpty')}
              </p>
            </article>
          ))}
        </section>
      )}

      <div className="card">
        <PilotClasses locale={locale} classes={content.classes} all={content.everyClass} />
      </div>

      <section className="card stack" aria-labelledby="impact-how-heading">
        <h2 id="impact-how-heading">{t('skills.impactHowTitle')}</h2>
        <dl className="pilot-how">
          {pilotGoalKinds.map((kind) => (
            <div key={kind}>
              <dt>{t(`skills.pilotGoal_${kind}`)}</dt>
              <dd>{t(`skills.pilotGoalHow_${kind}`)}</dd>
            </div>
          ))}
        </dl>
        <h3>{t('skills.impactLimitsTitle')}</h3>
        <p data-testid="impact-limits">{t('skills.impactLimits')}</p>
      </section>
    </>
  );
}

/** The report's heading: school, title, the source of its numbers and when they were sealed. */
export function ImpactHeading(props: {
  readonly locale: Locale;
  readonly content: ImpactContent;
  readonly publishedAt: Date;
  readonly timeZone: string;
}) {
  const { locale, content } = props;
  const t = createTranslator(locale);
  const date = dayFormat(locale);
  const sealed = new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeStyle: 'long',
    timeZone: props.timeZone,
  });
  return (
    <header className="stack pilot-report-head impact-head">
      <p className="profile-eyebrow">{content.schoolName}</p>
      <h1>{content.title}</h1>
      <p>
        {t('skills.pilotDates', { from: date(content.during.from), to: date(content.during.to) })}
      </p>
      <p className="pilot-source" data-testid="impact-source">
        {t('skills.impactSource', { school: content.schoolName })}
      </p>
      <p className="hint" data-testid="impact-frozen">
        {t('skills.impactFrozen', { date: sealed.format(props.publishedAt) })}
      </p>
    </header>
  );
}

/** The seal: report code, fingerprint and whether the numbers still match it. */
export function ImpactSeal(props: {
  readonly locale: Locale;
  readonly code: string;
  readonly fingerprint: string;
  readonly verified: boolean;
}) {
  const t = createTranslator(props.locale);
  return (
    <section
      className={props.verified ? 'card stack impact-seal is-verified' : 'card stack impact-seal'}
      aria-labelledby="impact-seal-heading"
      data-testid="impact-seal"
    >
      <h2 id="impact-seal-heading">{t('skills.impactSealTitle')}</h2>
      <p className={props.verified ? 'impact-verified' : 'alert'} data-testid="impact-verified">
        {props.verified ? t('skills.impactVerified') : t('skills.impactNotVerified')}
      </p>
      <dl className="impact-seal-facts">
        <div>
          <dt>{t('skills.impactCode')}</dt>
          <dd data-testid="impact-code">{props.code}</dd>
        </div>
        <div>
          <dt>{t('skills.impactFingerprint')}</dt>
          <dd className="impact-fingerprint" data-testid="impact-fingerprint">
            {props.fingerprint}
          </dd>
        </div>
      </dl>
      <p className="hint">{t('skills.impactSealHow')}</p>
    </section>
  );
}

/** The school's own summary, labelled as theirs: not measured and not sealed. */
export function ImpactSummary(props: { readonly locale: Locale; readonly summary: string }) {
  const t = createTranslator(props.locale);
  return (
    <section className="card stack impact-summary" aria-labelledby="impact-words-heading">
      <h2 id="impact-words-heading">{t('skills.impactSummaryTitle')}</h2>
      <p className="hint">{t('skills.impactSummaryNote')}</p>
      <p className="pilot-lesson" data-testid="impact-summary-text">
        {props.summary}
      </p>
    </section>
  );
}
