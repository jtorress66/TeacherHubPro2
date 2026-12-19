import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { LocalDate } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { deletePilotAction, finishPilotAction } from '../../../_lib/pilot-actions.ts';
import { NewPilotForm, PilotButton, PilotLessonForm } from '../../../../components/pilot-forms.tsx';
import { PilotClasses, PilotGoalGuide, PilotMeasures } from '../../../../components/pilot-view.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const steps = [
  'skills.pilotStep1',
  'skills.pilotStep2',
  'skills.pilotStep3',
  'skills.pilotStep4',
] as const;

const doneKeys = {
  created: 'skills.pilotDone_created',
  finished: 'skills.pilotDone_finished',
  lesson: 'skills.pilotDone_lesson',
  deleted: 'skills.pilotDone_deleted',
} as const;

const isDone = (value: unknown): value is keyof typeof doneKeys =>
  typeof value === 'string' && value in doneKeys;

/**
 * TeacherHubPro 2.0: the school's structured pilot. Whoever runs the school sets one up and
 * finishes it; its principal views it. Goals measured before and so far from recorded results,
 * and each finished pilot's frozen results.
 */
export default async function PilotPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const query = await props.searchParams;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const timeZone = await teacherTimeZone();
  const found = await getAppContainer().getPilots.execute({ actor: user, timeZone });
  if (!found.ok) notFound();
  const { current, finished, classes, canManage } = found.value;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const date = (value: LocalDate) => day.format(new Date(`${value}T12:00:00Z`));
  const finishedDay = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone });
  const base = `/${locale}/app/pilot`;

  return (
    <section className="stack pilot-page">
      <header className="page-hero card growth-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('skills.pilotEyebrow')}</p>
          <h1>{t('skills.pilotNav')}</h1>
          <p>{t('skills.pilotIntro')}</p>
          {canManage ? null : (
            <p className="growth-private" data-testid="pilot-view-only">
              {t('skills.pilotViewOnly')}
            </p>
          )}
        </div>
      </header>
      {isDone(query.done) ? (
        <p className="notice" role="status">
          {t(doneKeys[query.done])}
        </p>
      ) : null}
      <section className="card stack" aria-labelledby="pilot-steps-heading">
        <h2 id="pilot-steps-heading">{t('skills.pilotStepsTitle')}</h2>
        <ol className="project-steps">
          {steps.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </section>

      {current === null ? (
        canManage ? (
          <NewPilotForm locale={locale} classes={classes} />
        ) : (
          <p className="card muted">{t('skills.pilotNone')}</p>
        )
      ) : (
        <section
          id="pilot-current"
          className="card stack pilot-current"
          aria-labelledby="pilot-current-heading"
          data-testid="pilot-current"
        >
          <div className="pilot-head">
            <div>
              <p className="profile-eyebrow">{t('skills.pilotCurrentTitle')}</p>
              <h2 id="pilot-current-heading">{current.pilot.name}</h2>
              <p className="hint">
                {t('skills.pilotDates', {
                  from: date(current.pilot.startDate),
                  to: date(current.pilot.endDate),
                })}
              </p>
            </div>
            <span className={`badge pilot-status pilot-status-${current.status}`}>
              {t(`skills.pilotStatus_${current.status}`)}
            </span>
          </div>
          {current.periods === null || current.measures === null ? (
            <p className="muted">
              {t('skills.pilotStartsOn', { date: date(current.pilot.startDate) })}
            </p>
          ) : (
            <>
              <p className="hint" data-testid="pilot-periods">
                {t('skills.pilotPeriods', {
                  beforeFrom: date(current.periods.before.from),
                  beforeTo: date(current.periods.before.to),
                  afterFrom: date(current.periods.after.from),
                  afterTo: date(current.periods.after.to),
                })}
              </p>
              <PilotMeasures
                locale={locale}
                measures={current.measures}
                finished={false}
                labelledBy="pilot-current-heading"
              />
            </>
          )}
          <PilotClasses
            locale={locale}
            classes={current.classes}
            all={current.pilot.classIds.length === 0}
          />
          <div className="actions pilot-actions">
            <Link className="button secondary" href={`${base}/${current.pilot.id}`}>
              {t('skills.pilotOpenReport')}
            </Link>
            {canManage && current.status === 'running' ? (
              <PilotButton
                action={finishPilotAction}
                values={{ locale, pilotId: current.pilot.id }}
                label={t('skills.pilotFinish')}
              />
            ) : null}
            {canManage ? (
              <PilotButton
                action={deletePilotAction}
                values={{ locale, pilotId: current.pilot.id }}
                label={t('skills.pilotDelete')}
                tone="danger"
              />
            ) : null}
          </div>
          {canManage && current.status === 'running' ? (
            <p className="hint">{t('skills.pilotFinishHint')}</p>
          ) : null}
        </section>
      )}

      {finished.length === 0 ? null : (
        <section className="stack" aria-labelledby="pilot-finished-heading">
          <h2 id="pilot-finished-heading">{t('skills.pilotFinishedTitle')}</h2>
          {finished.map((pilot) => (
            <article
              key={pilot.id}
              id={`pilot-${pilot.id}`}
              className="card stack pilot-finished"
              aria-labelledby={`pilot-${pilot.id}-heading`}
              data-testid="pilot-finished"
            >
              <div className="pilot-head">
                <div>
                  <h3 id={`pilot-${pilot.id}-heading`}>{pilot.name}</h3>
                  <p className="hint">
                    {t('skills.pilotDates', {
                      from: date(pilot.startDate),
                      to: date(pilot.endDate),
                    })}
                    {pilot.finishedAt === null
                      ? ''
                      : ` · ${t('skills.pilotFinishedOn', { date: finishedDay.format(pilot.finishedAt) })}`}
                  </p>
                </div>
                <span className="badge pilot-status pilot-status-finished">
                  {t('skills.pilotStatus_finished')}
                </span>
              </div>
              {pilot.report === null ? null : (
                <PilotMeasures
                  locale={locale}
                  measures={pilot.report.measures}
                  finished
                  labelledBy={`pilot-${pilot.id}-heading`}
                />
              )}
              {canManage ? (
                <PilotLessonForm locale={locale} pilotId={pilot.id} lesson={pilot.lesson} />
              ) : (
                <div className="stack">
                  <h4>{t('skills.pilotLesson')}</h4>
                  <p className={pilot.lesson === null ? 'muted' : 'pilot-lesson'}>
                    {pilot.lesson ?? t('skills.pilotLessonEmpty')}
                  </p>
                </div>
              )}
              <div className="actions pilot-actions">
                <Link className="button secondary" href={`${base}/${pilot.id}`}>
                  {t('skills.pilotOpenReport')}
                </Link>
                {canManage ? (
                  <PilotButton
                    action={deletePilotAction}
                    values={{ locale, pilotId: pilot.id }}
                    label={t('skills.pilotDelete')}
                    tone="danger"
                  />
                ) : null}
              </div>
            </article>
          ))}
        </section>
      )}
      <PilotGoalGuide locale={locale} />
    </section>
  );
}
