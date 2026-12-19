import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createTranslator } from '@thp/i18n';
import { SuperAdminNav } from '../../../../components/super-admin-nav.tsx';
import { superAdminSampleLabel } from '../../../../server/sample-school.ts';
import { teacherTimeZone } from '../../../_lib/time-zone.ts';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** The super admin overview: platform numbers, the newest users and every school. */
export default async function SuperAdminPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const timeZone = await teacherTimeZone();
  const overview = await getAppContainer().getPlatformOverview.execute({ actor: user });
  if (!overview.ok) notFound();
  const { counts, recentUsers, schools } = overview.value;
  const growth = await getAppContainer().getGrowthUsage.execute({ actor: user });
  const pilots = await getAppContainer().listAllPilots.execute({ actor: user });
  const pilotDay = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const pilotDate = (value: string) => pilotDay.format(new Date(`${value}T12:00:00Z`));
  const base = `/${locale}/app/super-admin`;
  const stats = [
    ['stat_schools', counts.schools],
    ['stat_teachers', counts.users.teacher],
    ['stat_admins', counts.users.school_admin + counts.users.super_admin],
    ['stat_classes', counts.classes],
    ['stat_students', counts.students],
    ['stat_plans', counts.lessonPlans],
  ] as const;

  return (
    <section className="stack">
      <h1>{t('superAdmin.title')}</h1>
      <SuperAdminNav locale={locale} />
      <dl className="stats" aria-label={t('superAdmin.overview')}>
        {stats.map(([key, value]) => (
          <div key={key}>
            <dt>{t(`superAdmin.${key}`)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {growth.ok ? (
        <section className="card stack" aria-labelledby="growth-usage-heading">
          <h2 id="growth-usage-heading">{t('skills.growthUsageTitle')}</h2>
          <p className="hint">{t('skills.growthUsagePrivate')}</p>
          <dl className="stats" aria-label={t('skills.growthUsageTitle')}>
            {(
              [
                ['growthUsageTeachers', growth.value.teachers],
                ['growthUsageGoals', growth.value.goals],
                ['growthUsageReflections', growth.value.reflections],
                ['growthUsageReviews', growth.value.reviews],
              ] as const
            ).map(([key, value]) => (
              <div key={key}>
                <dt>{t(`skills.${key}`)}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
      {pilots.ok ? (
        <section className="card stack" aria-labelledby="pilots-heading">
          <h2 id="pilots-heading">{t('skills.pilotAdminTitle')}</h2>
          {pilots.value.length === 0 ? (
            <p className="muted">{t('skills.pilotAdminEmpty')}</p>
          ) : (
            <ul className="list" data-testid="super-admin-pilots">
              {pilots.value.map(({ pilot, school }) => (
                <li key={pilot.id}>
                  <Link href={`/${locale}/app/pilot/${pilot.id}?school=${pilot.schoolId}`}>
                    {pilot.name}
                  </Link>{' '}
                  <span className="hint">
                    {school?.name ?? pilot.schoolId} ·{' '}
                    {t('skills.pilotDates', {
                      from: pilotDate(pilot.startDate),
                      to: pilotDate(pilot.endDate),
                    })}
                  </span>{' '}
                  <span className="badge">
                    {pilot.finishedAt === null
                      ? t('skills.pilotStatus_running')
                      : t('skills.pilotStatus_finished')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
      <section className="card stack" aria-labelledby="recent-heading">
        <h2 id="recent-heading">{t('superAdmin.recentUsers')}</h2>
        <ul className="list">
          {recentUsers.map((person) => (
            <li key={person.id}>
              <Link href={`${base}/schools/${person.schoolId}/users/${person.id}`}>
                {person.name}
              </Link>{' '}
              <span className="hint">
                {person.email} · {t(`admin.role_${person.role}`)}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="card stack" aria-labelledby="schools-heading">
        <h2 id="schools-heading">{t('superAdmin.schools')}</h2>
        <ul className="list">
          {schools.map(({ school, counts: c, sample }) => (
            <li key={school.id}>
              <Link href={`${base}/schools/${school.id}`}>{school.name}</Link>{' '}
              <span className="hint">
                {t('superAdmin.schoolCounts', {
                  users: c.users,
                  classes: c.classes,
                  students: c.students,
                })}
              </span>
              {sample === null ? null : (
                <span className="badge sample-label" data-testid="sample-label">
                  {superAdminSampleLabel(sample, locale, timeZone)}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
