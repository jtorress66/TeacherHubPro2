import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { JobId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { JobProgress } from '../../../../../../../components/job-progress.tsx';
import { MisconceptionsForm } from '../../../../../../../components/lessons/misconceptions-form.tsx';
import { getAppContainer } from '../../../../../../../container.ts';
import { requireUser } from '../../../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; sessionId: string; jobId: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/**
 * Waits for the AI, then shows its draft of what the class misunderstood: slide by slide, with
 * the evidence, an idea to reteach it, and the students by number and first name. Only the
 * lesson's teacher can open it. A draft for them alone, never a grade.
 */
export default async function LessonMisconceptionsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { sessionId, jobId } = await props.params;
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const job = await app.getJob.execute({ actor: user, jobId: jobId as JobId });
  if (!job.ok) notFound();
  const answersHref = `/${locale}/app/lessons/${sessionId}/results`;
  const back = (
    <p>
      <Link href={answersHref}>← {t('lessons.backToAnswers')}</Link>
    </p>
  );

  if (job.value.status !== 'completed') {
    return (
      <section className="stack">
        {back}
        <h1>{t('lessons.summaryTitle')}</h1>
        <JobProgress
          locale={locale}
          jobId={job.value.id}
          retryHref={answersHref}
          labels={{
            working: t('lessons.summaryWorking'),
            failed: t('drafts.failed'),
            tryAgain: t('drafts.tryAgain'),
            open: t('lessons.summaryTitle'),
          }}
        />
      </section>
    );
  }

  const found = await app.getLessonMisconceptions.execute({ actor: user, jobId: job.value.id });
  if (!found.ok || found.value.session.id !== sessionId) notFound();
  const { session, summary, students } = found.value;
  const names = new Map(students.map((s) => [s.number, s.name]));
  const label = (n: number) => {
    const name = names.get(n) ?? '';
    return name === '' ? t('lessons.studentNumber', { n }) : t('lessons.studentNamed', { n, name });
  };
  const lang = session.language ?? undefined;

  return (
    <section className="stack">
      {back}
      <h1>{t('lessons.summaryTitle')}</h1>
      <p className="muted">{session.title}</p>
      <p className="notice">{t('lessons.summaryDraftNote')}</p>

      <h2>{t('lessons.misunderstood')}</h2>
      {summary.misunderstandings.length === 0 ? (
        <p>{t('lessons.noMisunderstandings')}</p>
      ) : (
        <ol className="misconception-list">
          {summary.misunderstandings.map((m, index) => {
            const prompt = session.slides[m.slide - 1]?.activity?.prompt;
            return (
              <li key={index} className="card stack">
                <p className="slide-activity-kind">{t('lessons.onSlide', { n: m.slide })}</p>
                {prompt === undefined ? null : (
                  <p className="muted" lang={lang}>
                    {prompt}
                  </p>
                )}
                <h3 lang={lang}>{m.idea}</h3>
                <p>
                  <strong>{t('lessons.evidence')}</strong> <span lang={lang}>{m.evidence}</span>
                </p>
                <p>
                  <strong>{t('lessons.reteach')}</strong> <span lang={lang}>{m.reteach}</span>
                </p>
                {m.students.length === 0 ? null : (
                  <ul className="chip-list" aria-label={t('lessons.whichStudents')}>
                    {m.students.map((n) => (
                      <li key={n} className="chip">
                        {label(n)}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {summary.strengths.length === 0 ? null : (
        <>
          <h2>{t('lessons.understood')}</h2>
          <ul>
            {summary.strengths.map((strength, index) => (
              <li key={index} lang={lang}>
                {strength}
              </li>
            ))}
          </ul>
        </>
      )}

      <MisconceptionsForm
        locale={locale}
        sessionId={session.id}
        label={t('lessons.summaryAgain')}
      />
    </section>
  );
}
