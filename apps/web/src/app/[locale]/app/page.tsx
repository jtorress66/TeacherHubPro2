import type { Metadata } from 'next';
import Link from 'next/link';
import { localDateIn, type RecommendationKind } from '@thp/domain';
import { upcomingSchoolEvents } from '@thp/application';
import { createTranslator } from '@thp/i18n';
import { OnboardingChecklist } from '../../../components/onboarding-checklist.tsx';
import { SampleClassOffer } from '../../../components/sample-class-offer.tsx';
import { SchoolEventItems, postedOn } from '../../../components/school-news.tsx';
import { WelcomeTour } from '../../../components/welcome-tour.tsx';
import { CreateClassStep } from '../../../components/next-step.tsx';
import { getAppContainer } from '../../../container.ts';
import { formatDate, planName } from '../../../server/lesson-plan-display.ts';
import { planBadge, trialAiLabel } from '../../../server/plan-display.ts';
import { requireUser } from '../../_lib/auth.ts';
import { ClassroomIntelligence } from '../../../components/classroom-intelligence.tsx';
import { teacherTimeZone } from '../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('nav.dashboard') };
}

/** Where each suggestion takes the teacher. */
const actionPath: Readonly<Record<RecommendationKind, string>> = {
  attendance: '/app/attendance',
  intervention: '#at-risk',
  grading: '/app/gradebook',
  planning: '/app/plans',
};

/**
 * The Command Center: the teacher's day at a glance. Today's classes and attendance, what to
 * grade, students who may need help, suggestions and lessons coming up.
 */
export default async function DashboardPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user, school, subscription, access } = await requireUser(locale);
  const trialAiText = trialAiLabel(subscription, access, locale);
  const app = getAppContainer();
  const onboarding = await app.getOnboarding.execute({ actor: user, school });
  const readyPrep = await app.countReadyPrepBatches.execute({ actor: user });
  const timeZone = await teacherTimeZone();
  const center = await app.getCommandCenter.execute({ actor: user, timeZone });
  const intelligence = school.preview
    ? await app.getClassroomIntelligence.execute({ actor: user })
    : [];
  const saved = school.preview ? await app.getTimeSaved.execute({ actor: user, timeZone }) : null;
  const news = (await app.listAnnouncements.execute({ actor: user })).announcements.slice(0, 3);
  const coming = upcomingSchoolEvents(
    (await app.listSchoolEvents.execute({ actor: user, today: localDateIn(new Date(), timeZone) }))
      .events,
    localDateIn(new Date(), timeZone),
  ).slice(0, 5);
  const today = localDateIn(new Date(), timeZone);
  const lunchWeek = await app.getLunchWeek.execute({ actor: user, week: today });
  const toReview = await app.countReturnsToReview.execute({ actor: user });
  const newApplications = await app.countNewApplications.execute({ actor: user });
  const todaysLunch = lunchWeek.ok
    ? (lunchWeek.value.days.find((day) => day.date === today) ?? null)
    : null;
  const ownClasses = (await app.listClasses.execute({ actor: user })).filter(
    (cls) => cls.teacherId === user.id,
  );
  // Before the first class there is no day to show: one clear step, not a page of empty boxes.
  const nothingYet =
    ownClasses.length === 0 &&
    center.ok &&
    [
      center.value.classesToday,
      center.value.recommendations,
      center.value.atRisk,
      center.value.toGrade,
      center.value.upcoming,
    ].every((list) => list.length === 0);
  const base = `/${locale}`;
  // A sample school's bar says how long it has; its trial is not one the visitor can use.
  const inSample = (await app.getSampleSchool.execute({ actor: user })) !== null;

  return (
    <section className="stack">
      <h1>{t('dashboard.welcome', { name: user.name })}</h1>
      <p className="school-mark muted">
        {school.logoKey === null ? null : (
          // Decorative: the school's name is right next to it. The key changes with each upload.
          <img
            src={`/api/school-logo?v=${encodeURIComponent(school.logoKey)}`}
            alt=""
            className="school-logo"
            data-testid="school-logo"
          />
        )}
        {school.name}
      </p>
      {inSample ? null : (
        <p>
          <span className="badge" data-testid="plan-badge">
            {planBadge(subscription, access, locale)}
          </span>{' '}
          {trialAiText === null ? null : (
            <>
              <span className="badge" data-testid="trial-ai-left">
                {trialAiText}
              </span>{' '}
            </>
          )}
          {subscription?.status === 'trialing' && !access.owner ? (
            <Link href={`/${locale}/app/billing`}>{t('dashboard.seePlans')}</Link>
          ) : null}
        </p>
      )}
      <OnboardingChecklist locale={locale} state={onboarding} />
      {ownClasses.length === 0 ? <SampleClassOffer locale={locale} /> : null}
      <WelcomeTour locale={locale} />
      {intelligence.length === 0 ? null : (
        <ClassroomIntelligence
          locale={locale}
          classes={intelligence}
          timeSaved={saved?.ok === true ? saved.value : null}
        />
      )}
      {school.preview ? (
        <p className="card prep-ready growth-command" data-testid="growth-link">
          <span>
            <strong>{t('skills.growthNav')}</strong> · {t('skills.growthCommandHint')}
          </span>{' '}
          <Link className="button secondary" href={`${base}/app/growth`}>
            {t('skills.growthNav')}
          </Link>
        </p>
      ) : null}
      {newApplications === 0 ? null : (
        <p className="card prep-ready" data-testid="new-applications">
          {t('admissions.newCount', { count: newApplications })}{' '}
          <Link className="button" href={`${base}/app/applications`}>
            {t('admissions.navLink')}
          </Link>
        </p>
      )}
      {toReview === 0 ? null : (
        <p className="card prep-ready" data-testid="returns-to-review">
          {t('documents.toReview', { count: toReview })}{' '}
          <Link className="button" href={`${base}/app/documents`}>
            {t('documents.navLink')}
          </Link>
        </p>
      )}
      {todaysLunch === null ? null : (
        <p className="card" data-testid="today-lunch">
          <strong>{t('lunchMenu.dashboardToday')}:</strong> {todaysLunch.menu}
          {todaysLunch.allergyNotes === null ? null : (
            <span className="hint">
              {' '}
              · {t('lunchMenu.allergyLabel', { notes: todaysLunch.allergyNotes })}
            </span>
          )}{' '}
          <Link href={`${base}/app/lunch-menu`}>{t('lunchMenu.navLink')}</Link>
        </p>
      )}
      {news.length === 0 && coming.length === 0 ? null : (
        <section className="card stack" aria-labelledby="school-news-heading">
          <h2 id="school-news-heading">{t('schoolNews.dashboardHeading')}</h2>
          {news.length === 0 ? null : (
            <ul className="list" aria-label={t('schoolNews.navAnnouncements')}>
              {news.map(({ announcement, className }) => (
                <li key={announcement.id}>
                  <strong>{announcement.title}</strong>{' '}
                  <span className="hint">
                    {className ?? t('schoolNews.forSchool')} · {postedOn(announcement, locale)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {coming.length === 0 ? null : (
            <>
              <h3>{t('schoolNews.dashboardEvents')}</h3>
              <SchoolEventItems
                events={coming}
                locale={locale}
                label={t('schoolNews.dashboardEvents')}
              />
            </>
          )}
          <p>
            <Link href={`${base}/app/announcements`}>{t('schoolNews.seeAnnouncements')}</Link> ·{' '}
            <Link href={`${base}/app/school-calendar`}>{t('schoolNews.seeCalendar')}</Link>
          </p>
        </section>
      )}
      {readyPrep === 0 ? null : (
        <p className="card prep-ready" data-testid="prep-ready">
          {t('commandCenter.prepReady', { count: readyPrep })}{' '}
          <Link className="button" href={`/${locale}/app/prep`}>
            {t('commandCenter.prepReadyOpen')}
          </Link>
        </p>
      )}

      {nothingYet && !onboarding.show ? (
        <CreateClassStep locale={locale} text={t('nextStep.dashboard')} />
      ) : null}
      {center.ok && !nothingYet ? (
        <>
          <dl className="stats" aria-label={t('nav.dashboard')}>
            <div>
              <dt>{t('commandCenter.stat_classesToday')}</dt>
              <dd>{center.value.stats.classesToday}</dd>
            </div>
            <div>
              <dt>{t('commandCenter.stat_attendance')}</dt>
              <dd>
                {center.value.stats.attendanceDone} / {center.value.stats.classesToday}
              </dd>
            </div>
            <div>
              <dt>{t('commandCenter.stat_toGrade')}</dt>
              <dd>{center.value.stats.toGrade}</dd>
            </div>
            {center.value.studentFlags ? (
              <div>
                <dt>{t('commandCenter.stat_atRisk')}</dt>
                <dd>{center.value.stats.atRisk}</dd>
              </div>
            ) : null}
          </dl>

          <section className="card stack" aria-labelledby="suggestions-heading">
            <h2 id="suggestions-heading">{t('commandCenter.recommendations')}</h2>
            {center.value.recommendations.length === 0 ? (
              <p className="muted">{t('commandCenter.recommendationsEmpty')}</p>
            ) : (
              <ul className="list">
                {center.value.recommendations.map((r) => (
                  <li key={r.kind}>
                    <span className={`badge priority-${r.priority}`}>
                      {t(`commandCenter.priority_${r.priority}`)}
                    </span>{' '}
                    {t(`recommendation.${r.kind}`, { count: r.count })}{' '}
                    <Link
                      href={
                        actionPath[r.kind].startsWith('#')
                          ? actionPath[r.kind]
                          : `${base}${actionPath[r.kind]}`
                      }
                    >
                      {t(`recommendation.${r.kind}_action`)}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card stack" aria-labelledby="today-heading">
            <h2 id="today-heading">{t('commandCenter.today')}</h2>
            {center.value.classesToday.length === 0 ? (
              <p className="muted">{t('commandCenter.todayEmpty')}</p>
            ) : (
              <ul className="list">
                {center.value.classesToday.map(({ cls, students, attendance }) => (
                  <li key={cls.id}>
                    <Link href={`${base}/app/classes/${cls.id}`}>{cls.name}</Link>{' '}
                    <span className="hint">
                      {cls.schedule?.period == null
                        ? ''
                        : `${t('commandCenter.period', { period: cls.schedule.period })} · `}
                      {cls.schedule?.startTime == null ? '' : `${cls.schedule.startTime} · `}
                      {t('commandCenter.students', { count: students })}
                    </span>{' '}
                    {attendance === 'done' ? (
                      <span className="badge">{t('commandCenter.attendance_done')}</span>
                    ) : (
                      <Link
                        className="button secondary"
                        href={`${base}/app/classes/${cls.id}/attendance`}
                      >
                        {t('commandCenter.takeAttendance')}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {center.value.studentFlags ? (
            <section id="at-risk" className="card stack" aria-labelledby="at-risk-heading">
              <h2 id="at-risk-heading">{t('commandCenter.atRisk')}</h2>
              {center.value.atRisk.length === 0 ? (
                <p className="muted">{t('commandCenter.atRiskEmpty')}</p>
              ) : (
                <ul className="list" aria-label={t('commandCenter.atRisk')}>
                  {center.value.atRisk.map(({ student, cls, risk }) => (
                    <li key={student.id}>
                      <Link href={`${base}/app/classes/${cls.id}/students/${student.id}`}>
                        {student.firstName} {student.lastName}
                      </Link>{' '}
                      <span className="hint">
                        {cls.name} · {t('commandCenter.riskScore', { score: risk.score })}
                      </span>
                      <br />
                      {risk.factors
                        .map((factor) => t(`risk.${factor.kind}`, { value: factor.value }))
                        .join(' · ')}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}

          <section className="card stack" aria-labelledby="to-grade-heading">
            <h2 id="to-grade-heading">{t('commandCenter.toGrade')}</h2>
            {center.value.toGrade.length === 0 ? (
              <p className="muted">{t('commandCenter.toGradeEmpty')}</p>
            ) : (
              <ul className="list">
                {center.value.toGrade.map((item) => (
                  <li key={item.assignment.id}>
                    <Link
                      href={`${base}/app/classes/${item.assignment.classId}/assignments/${item.assignment.id}`}
                    >
                      {item.assignment.title}
                    </Link>{' '}
                    <span className="hint">
                      {item.className}
                      {item.assignment.dueDate === null
                        ? ''
                        : ` · ${t('commandCenter.due', { date: formatDate(item.assignment.dueDate, locale) })}`}
                    </span>{' '}
                    {item.overdue ? (
                      <span className="badge priority-high">{t('commandCenter.overdue')}</span>
                    ) : null}{' '}
                    {[
                      item.waiting > 0 ? t('commandCenter.waiting', { count: item.waiting }) : null,
                      item.ungraded > 0
                        ? t('commandCenter.ungraded', { count: item.ungraded })
                        : null,
                    ]
                      .filter((part) => part !== null)
                      .join(' · ')}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card stack" aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading">{t('commandCenter.upcoming')}</h2>
            {center.value.upcoming.length === 0 ? (
              <p className="muted">
                {t('commandCenter.upcomingEmpty')}{' '}
                <Link className="button secondary" href={`${base}/app/plans/new`}>
                  {t('nextStep.newPlan')}
                </Link>
              </p>
            ) : (
              <ul className="list">
                {center.value.upcoming.map(({ plan, className }) => (
                  <li key={plan.id}>
                    <Link href={`${base}/app/plans/${plan.id}`}>{planName(plan, locale)}</Link>{' '}
                    <span className="hint">{className ?? t('commandCenter.noClass')}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </section>
  );
}
