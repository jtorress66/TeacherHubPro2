import Link from 'next/link';
import { areasSeen, type Observation } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { deleteObservationAction } from '../../app/_lib/observation-actions.ts';
import { formatDate } from '../../server/lesson-plan-display.ts';
import { Hidden } from '../form-fields.tsx';

/** The teacher's own entries, the latest day first; each can be changed or deleted. */
export function ObservationTimeline(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly studentId: string;
  readonly observations: readonly Observation[];
  readonly tabHref: string;
  readonly printHref: string;
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  return (
    <section className="card stack profile-card" aria-labelledby="entries-heading">
      <div className="pattern-head">
        <h2 id="entries-heading">{t('observe.timeline')}</h2>
        {props.observations.length === 0 ? null : (
          <Link className="button secondary" href={props.printHref}>
            {t('observe.print')}
          </Link>
        )}
      </div>
      {props.observations.length === 0 ? (
        <p className="muted">{t('observe.timelineEmpty')}</p>
      ) : (
        <ol className="observation-list" aria-label={t('observe.timeline')}>
          {props.observations.map((entry) => {
            const date = formatDate(entry.seenOn, locale);
            return (
              <li key={entry.id} className="observation" data-testid="observation">
                <div className="observation-head">
                  <strong>{date}</strong>
                  {areasSeen(entry).map((area) => (
                    <span key={area} className="chip area-chip">
                      <span className={`area-dot area-${area}`} aria-hidden="true" />
                      {t(`skills.supportArea_${area}`)}
                    </span>
                  ))}
                  {entry.setting === null ? null : (
                    <span className="hint">{t(`observe.setting_${entry.setting}`)}</span>
                  )}
                </div>
                <ul className="observation-seen">
                  {entry.sightings.map((sighting) => (
                    <li key={sighting}>{t(`observe.sighting_${sighting}`)}</li>
                  ))}
                </ul>
                {entry.detail === null ? null : (
                  <p className="observation-detail">{entry.detail}</p>
                )}
                {entry.tried === null ? null : (
                  <p className="hint">
                    {t('observe.triedLine', { support: t(`skills.support_${entry.tried}`) })}
                    {' · '}
                    {t('observe.helped')}{' '}
                    {entry.helped === null
                      ? t('observe.helpedNone')
                      : t(`observe.helped_${entry.helped}`)}
                  </p>
                )}
                <div className="observation-actions">
                  <Link
                    href={`${props.tabHref}&edit=${entry.id}#observe`}
                    aria-label={t('observe.editOf', { date })}
                  >
                    {t('observe.edit')}
                  </Link>
                  <form action={deleteObservationAction} className="inline-form">
                    <Hidden
                      values={{
                        locale,
                        classId: props.classId,
                        studentId: props.studentId,
                        observationId: entry.id,
                      }}
                    />
                    <button
                      type="submit"
                      className="link-button"
                      aria-label={t('observe.deleteOf', { date })}
                    >
                      {t('observe.delete')}
                    </button>
                  </form>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
