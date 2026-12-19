import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { LocalDate, PilotId, SchoolId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { PrintButton } from '../../../../../components/browser-helpers.tsx';
import {
  PilotClasses,
  PilotGoalGuide,
  PilotMeasures,
} from '../../../../../components/pilot-view.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; pilotId: string }>;
  readonly searchParams: Promise<{ school?: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/**
 * TeacherHubPro 2.0: a pilot's report, ready to print or save as a PDF. Frozen once the pilot has
 * finished; live while it runs. A super admin opens any school's by naming the school.
 */
export default async function PilotReportPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { pilotId } = await props.params;
  const { school: schoolParam } = await props.searchParams;
  const { user, school } = await requireUser(locale);
  const superAdmin = user.role === 'super_admin';
  if (!school.preview && !superAdmin) notFound();
  const timeZone = await teacherTimeZone();
  const found = await getAppContainer().getPilot.execute({
    actor: user,
    pilotId: pilotId as PilotId,
    timeZone,
    schoolId: superAdmin && schoolParam !== undefined ? (schoolParam as SchoolId) : undefined,
  });
  if (!found.ok) notFound();
  const { pilot, status, periods, classes, measures, schoolName } = found.value;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' });
  const date = (value: LocalDate) => day.format(new Date(`${value}T12:00:00Z`));
  const frozenDay = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone });
  const back =
    superAdmin && schoolParam !== undefined ? `/${locale}/app/super-admin` : `/${locale}/app/pilot`;

  return (
    <section className="stack report pilot-report">
      <p className="no-print">
        <Link href={back}>← {t('skills.pilotBack')}</Link>
      </p>
      <header className="stack pilot-report-head">
        <p className="profile-eyebrow">{schoolName}</p>
        <h1>{t('skills.pilotReportTitle', { name: pilot.name })}</h1>
        <p>
          {t('skills.pilotDates', { from: date(pilot.startDate), to: date(pilot.endDate) })} ·{' '}
          <span className={`badge pilot-status pilot-status-${status}`}>
            {t(`skills.pilotStatus_${status}`)}
          </span>
        </p>
        <p className="pilot-source" data-testid="pilot-source">
          {t('skills.pilotReportSource', { school: schoolName })}
        </p>
        <p className="hint" data-testid="pilot-frozen">
          {pilot.finishedAt === null
            ? t('skills.pilotReportLive')
            : t('skills.pilotReportFrozen', { date: frozenDay.format(pilot.finishedAt) })}
        </p>
        <div className="no-print">
          <PrintButton locale={locale} />
        </div>
      </header>
      <section className="card stack" aria-labelledby="pilot-results-heading">
        <h2 id="pilot-results-heading">{t('skills.pilotResultsTitle')}</h2>
        {periods === null || measures === null ? (
          <p className="muted">{t('skills.pilotStartsOn', { date: date(pilot.startDate) })}</p>
        ) : (
          <>
            <p className="hint">
              {t('skills.pilotPeriods', {
                beforeFrom: date(periods.before.from),
                beforeTo: date(periods.before.to),
                afterFrom: date(periods.after.from),
                afterTo: date(periods.after.to),
              })}
            </p>
            <PilotMeasures
              locale={locale}
              measures={measures}
              finished={pilot.finishedAt !== null}
              labelledBy="pilot-results-heading"
            />
          </>
        )}
      </section>
      <div className="card">
        <PilotClasses locale={locale} classes={classes} all={pilot.classIds.length === 0} />
      </div>
      {pilot.finishedAt === null ? null : (
        <section className="card stack" aria-labelledby="pilot-lesson-heading">
          <h2 id="pilot-lesson-heading">{t('skills.pilotLesson')}</h2>
          <p className={pilot.lesson === null ? 'muted' : 'pilot-lesson'}>
            {pilot.lesson ?? t('skills.pilotLessonEmpty')}
          </p>
        </section>
      )}
      <PilotGoalGuide locale={locale} />
    </section>
  );
}
