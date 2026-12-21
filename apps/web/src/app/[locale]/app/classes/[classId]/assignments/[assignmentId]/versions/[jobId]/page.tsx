import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { adaptableText, type JobId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { ApproveAdaptationForm } from '../../../../../../../../../components/adaptation-forms.tsx';
import { JobProgress } from '../../../../../../../../../components/job-progress.tsx';
import { getAppContainer } from '../../../../../../../../../container.ts';
import { requireUser } from '../../../../../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{
    locale: string;
    classId: string;
    assignmentId: string;
    jobId: string;
  }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/**
 * Learning differences: waits for the AI, then shows its version beside the original, every
 * line editable, with the students who get it ticked from their supports. Nothing is saved, and
 * no student sees it, before the teacher approves.
 */
export default async function AdaptedVersionPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId, assignmentId, jobId } = await props.params;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const app = getAppContainer();
  const job = await app.getJob.execute({ actor: user, jobId: jobId as JobId });
  if (!job.ok) notFound();
  const assignmentHref = `/${locale}/app/classes/${classId}/assignments/${assignmentId}`;
  const back = (
    <p>
      <Link href={`${assignmentHref}#versions-heading`}>← {t('skills.versionsBack')}</Link>
    </p>
  );

  if (job.value.status !== 'completed') {
    return (
      <section className="stack">
        {back}
        <h1>{t('skills.versionsReview')}</h1>
        <JobProgress
          locale={locale}
          jobId={job.value.id}
          retryHref={`${assignmentHref}#versions-heading`}
          labels={{
            working: t('skills.versionsWorking'),
            failed: t('drafts.failed'),
            tryAgain: t('drafts.tryAgain'),
            open: t('skills.versionsReview'),
          }}
        />
      </section>
    );
  }

  const found = await app.getAdaptationDraft.execute({ actor: user, jobId: job.value.id });
  if (!found.ok || found.value.assignment.id !== assignmentId) notFound();
  const draft = found.value;
  const original = adaptableText(draft.assignment);
  const adapted = new Map(draft.text.questions.map((q) => [q.id, q]));
  const numberOf = new Map(draft.assignment.questions.map((q, i) => [q.id, i + 1]));
  const suggested = new Set<string>(draft.suggested);
  const areas = draft.areas.map((area) => t(`skills.supportArea_${area}`)).join(', ');

  return (
    <section className="stack">
      {back}
      <h1>{t('skills.versionsReview')}</h1>
      <p className="muted">
        {draft.assignment.title} · {t('skills.versionsFor', { areas })}
      </p>
      {draft.current ? (
        <>
          <p className="notice">{t('skills.versionsDraftNote')}</p>
          <ApproveAdaptationForm
            locale={locale}
            classId={classId}
            assignmentId={assignmentId}
            jobId={job.value.id}
            instructions={{ original: original.instructions, adapted: draft.text.instructions }}
            hasMatching={draft.assignment.questions.some((q) => q.type === 'matching')}
            questions={original.questions.map((question) => {
              const version = adapted.get(question.id);
              return {
                id: question.id,
                number: numberOf.get(question.id) ?? 0,
                original: question,
                adapted: {
                  prompt: version?.prompt ?? question.prompt,
                  instructions: version?.instructions ?? null,
                  options: version?.options ?? question.options,
                },
              };
            })}
            students={draft.students.map((student) => ({
              id: student.id,
              name: `${student.lastName}, ${student.firstName}`,
              suggested: suggested.has(student.id),
            }))}
          />
        </>
      ) : (
        <p role="status" className="notice">
          {t('skills.versionsChanged')}
        </p>
      )}
    </section>
  );
}
