import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { localDateIn, type ClassId, type StudentId, type TimelineEvent } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { ContactsForm } from '../../../../../../../components/contacts-form.tsx';
import { JobProgress } from '../../../../../../../components/job-progress.tsx';
import { AddNoteForm, InsightForm } from '../../../../../../../components/student360-forms.tsx';
import { LearningProfile } from '../../../../../../../components/learning-profile.tsx';
import { ObservationsTab } from '../../../../../../../components/observations/observations-tab.tsx';
import { StudentTabs } from '../../../../../../../components/student-tabs.tsx';
import { studentTabOf } from '../../../../../../../server/student-tabs.ts';
import { getAppContainer } from '../../../../../../../container.ts';
import { formatRate } from '../../../../../../../server/attendance-display.ts';
import { formatPercent } from '../../../../../../../server/gradebook-display.ts';
import { formatDate } from '../../../../../../../server/lesson-plan-display.ts';
import { deleteStudentNoteAction } from '../../../../../../_lib/student360-actions.ts';
import { requireUser } from '../../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../../locale-param.ts';
import { TrialAiNotice } from '../../../../../../../components/trial-ai-notice.tsx';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; classId: string; studentId: string }>;
  readonly searchParams: Promise<{ job?: string; tab?: string; saved?: string; edit?: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

function eventText(event: TimelineEvent, locale: Locale): string {
  const t = createTranslator(locale);
  switch (event.kind) {
    case 'grade':
      return `${event.title}: ${t(`gradebook.status_${event.status}`)}${
        event.percentage === null ? '' : ` · ${formatPercent(event.percentage, locale)}`
      }`;
    case 'attendance':
      return [
        t(`attendance.status_${event.status}`),
        event.minutesLate === null
          ? null
          : t('student360.minutesLate', { minutes: event.minutesLate }),
        event.note,
      ]
        .filter((part) => part !== null)
        .join(' · ');
    case 'due':
      return `${t('student360.due', { title: event.title })} (${
        event.graded ? t('student360.graded') : t('student360.notGraded')
      })`;
    default:
      return `${t('student360.noteDate')}: ${event.text}`;
  }
}

/**
 * Student 360: one student's average, attendance and missing work, a timeline, the teacher's own
 * private notes, and an AI insight they can ask for.
 */
export default async function Student360Page(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId, studentId } = await props.params;
  const { job, tab, saved, edit } = await props.searchParams;
  const { user, school } = await requireUser(locale);
  const view = await getAppContainer().getStudent360.execute({
    actor: user,
    classId: classId as ClassId,
    studentId: studentId as StudentId,
    timeZone: await teacherTimeZone(),
  });
  if (!view.ok) notFound();
  const { student, cls, summary, notes, insight, insightsOn } = view.value;
  const { stats } = summary;
  const path = `/${locale}/app/classes/${classId}/students/${studentId}`;
  const ids = { locale, classId, studentId };
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const profile = school.preview
    ? await getAppContainer().getLearningProfile.execute({
        actor: user,
        classId: cls.id,
        studentId: student.id,
      })
    : null;
  const contacts = await getAppContainer().getStudentContacts.execute({
    actor: user,
    studentId: student.id,
  });

  // Learning paths the student was given, as practice on the profile (drafts are not theirs yet).
  const learning =
    profile?.ok === true
      ? await getAppContainer().getStudentLearning.execute({ actor: user, studentId: student.id })
      : null;
  const practice =
    learning?.ok === true
      ? learning.value.paths
          .filter(({ path }) => path.status !== 'draft')
          .map(({ path, progress }) => ({
            id: path.id,
            title: path.title,
            focus: path.focus,
            standards: path.standards,
            done: progress.done,
            total: progress.total,
            average: progress.average,
          }))
      : [];

  // In the 2.0 preview the insight lives on the Notes tab.
  const insightHref = profile?.ok === true ? `${path}?tab=notes` : path;
  const statsPart = (
    <>
      <dl className="stats" aria-label={student.firstName}>
        <div>
          <dt>{t('student360.average')}</dt>
          <dd data-testid="student-average">
            {stats.average === null ? t('student360.none') : formatPercent(stats.average, locale)}
            {stats.letter === null ? '' : ` (${stats.letter})`}
          </dd>
        </div>
        <div>
          <dt>{t('student360.attendanceRate')}</dt>
          <dd>{formatRate(stats.attendanceRate, locale)}</dd>
        </div>
        <div>
          <dt>{t('student360.missing')}</dt>
          <dd data-testid="student-missing">{stats.missing}</dd>
        </div>
      </dl>
    </>
  );
  const contactsPart = (
    <>
      {contacts.ok ? (
        <section id="contacts" className="card stack" aria-labelledby="contacts-heading">
          <h2 id="contacts-heading">{t('contacts.heading')}</h2>
          <p className="hint">{t('contacts.intro')}</p>
          <ContactsForm
            locale={locale}
            classId={classId}
            studentId={student.id}
            contacts={contacts.value}
          />
        </section>
      ) : null}
    </>
  );
  const missingPart = (
    <>
      <section className="card stack" aria-labelledby="missing-heading">
        <h2 id="missing-heading">{t('student360.missing')}</h2>
        {summary.missing.length === 0 ? (
          <p className="muted">{t('student360.missingEmpty')}</p>
        ) : (
          <ul className="list">
            {summary.missing.map((assignment) => (
              <li key={assignment.id}>
                {assignment.title}
                {assignment.dueDate === null ? '' : ` · ${formatDate(assignment.dueDate, locale)}`}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
  const insightPart = (
    <>
      {insightsOn ? (
        <section id="insight" className="card stack" aria-labelledby="insight-heading">
          <h2 id="insight-heading">{t('student360.insight')}</h2>
          <p className="hint">{t('student360.insightIntro')}</p>
          {job === undefined ? null : (
            <JobProgress
              locale={locale}
              jobId={job}
              doneHref={insightHref}
              retryHref={insightHref}
              labels={{
                working: t('student360.working'),
                failed: t('drafts.failed'),
                tryAgain: t('drafts.tryAgain'),
                open: t('student360.open'),
              }}
            />
          )}
          {insight === null ? null : (
            <div className="stack">
              <ul className="list" aria-label={t('student360.insight')}>
                {insight.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
              <p className="hint">
                {t('student360.insightDraft', { date: day.format(insight.generatedAt) })}
              </p>
            </div>
          )}
          {job === undefined ? <InsightForm {...ids} again={insight !== null} /> : null}
        </section>
      ) : null}
    </>
  );
  const notesPart = (
    <>
      <section className="card stack" aria-labelledby="notes-heading">
        <h2 id="notes-heading">{t('student360.notes')}</h2>
        <p className="hint">{t('student360.notesHint')}</p>
        {notes.length === 0 ? (
          <p className="muted">{t('student360.notesEmpty')}</p>
        ) : (
          <ul className="list" aria-label={t('student360.notes')}>
            {notes.map((note) => (
              <li key={note.id}>
                <span className="hint">{day.format(note.createdAt)}</span> {note.text}{' '}
                <form action={deleteStudentNoteAction} className="inline-form">
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="classId" value={classId} />
                  <input type="hidden" name="studentId" value={studentId} />
                  <input type="hidden" name="noteId" value={note.id} />
                  <button type="submit" className="link-button">
                    {t('student360.deleteNote')}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <AddNoteForm {...ids} />
      </section>
    </>
  );
  const timelinePart = (
    <>
      <section className="card stack" aria-labelledby="timeline-heading">
        <h2 id="timeline-heading">{t('student360.timeline')}</h2>
        {summary.timeline.length === 0 ? (
          <p className="muted">{t('student360.timelineEmpty')}</p>
        ) : (
          <ol className="list" aria-label={t('student360.timeline')}>
            {summary.timeline.map((event, index) => (
              <li key={`${event.kind}-${String(index)}`}>
                <span className="hint">
                  {event.date === null ? '—' : formatDate(event.date, locale)}
                </span>{' '}
                {eventText(event, locale)}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );

  if (profile?.ok === true) {
    const current = job === undefined ? studentTabOf(tab) : 'notes';
    const timeZone = await teacherTimeZone();
    const log =
      current === 'observations'
        ? await getAppContainer().getObservations.execute({
            actor: user,
            classId: cls.id,
            studentId: student.id,
            timeZone,
          })
        : null;
    return (
      <section className="stack">
        <p className="no-print">
          <Link href={`/${locale}/app/classes/${cls.id}`}>← {t('student360.back')}</Link>
        </p>
        <TrialAiNotice locale={locale} />
        <StudentTabs locale={locale} path={path} current={current} />
        {current === 'profile' ? (
          <LearningProfile
            locale={locale}
            view={profile.value}
            stats={stats}
            editHref={`${path}/edit`}
            saved={saved === 'supports'}
            sharing={saved === 'shared' || saved === 'unshared' ? saved : null}
            practice={practice}
          />
        ) : (
          <header className="profile-hero profile-hero-compact card">
            <h1>
              {student.firstName} {student.lastName}
            </h1>
            <p className="muted">
              {cls.name} · <Link href={`${path}/edit`}>{t('student360.edit')}</Link>
            </p>
          </header>
        )}
        {current === 'work' ? (
          <>
            {statsPart}
            {contactsPart}
            {missingPart}
            {timelinePart}
          </>
        ) : null}
        {log?.ok === true ? (
          <ObservationsTab
            locale={locale}
            path={path}
            log={log.value}
            today={localDateIn(new Date(), timeZone)}
            saved={saved === 'observation'}
            edit={edit}
          />
        ) : null}
        {current === 'notes' ? (
          <>
            {insightPart}
            {notesPart}
          </>
        ) : null}
      </section>
    );
  }

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/classes/${cls.id}`}>← {t('student360.back')}</Link>
      </p>
      <h1>
        {student.firstName} {student.lastName}
      </h1>
      <TrialAiNotice locale={locale} />
      <p className="muted">
        {cls.name} · <Link href={`${path}/edit`}>{t('student360.edit')}</Link>
      </p>
      {statsPart}
      {contactsPart}
      {missingPart}
      {insightPart}
      {notesPart}
      {timelinePart}
    </section>
  );
}
