import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { JobId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { JobProgress } from '../../../../../../../../../components/job-progress.tsx';
import { getAppContainer } from '../../../../../../../../../container.ts';
import { approveStandardsAction } from '../../../../../../../../_lib/assignment-standards-actions.ts';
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
 * TeacherHubPro 2.0: waits for the AI, then shows its suggested standards for each question,
 * ticked, beside the ones the question already has. The teacher changes any of them and approves;
 * nothing is saved before that.
 */
export default async function StandardSuggestionsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId, assignmentId, jobId } = await props.params;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const app = getAppContainer();
  const job = await app.getJob.execute({ actor: user, jobId: jobId as JobId });
  if (!job.ok) notFound();
  const questionsHref = `/${locale}/app/classes/${classId}/assignments/${assignmentId}/questions`;
  const back = (
    <p>
      <Link href={`${questionsHref}#question-standards-heading`}>
        ← {t('standards.suggestBack')}
      </Link>
    </p>
  );

  if (job.value.status !== 'completed') {
    return (
      <section className="stack">
        {back}
        <h1>{t('standards.suggestTitle')}</h1>
        <JobProgress
          locale={locale}
          jobId={job.value.id}
          retryHref={questionsHref}
          labels={{
            working: t('standards.suggestWorking'),
            failed: t('drafts.failed'),
            tryAgain: t('drafts.tryAgain'),
            open: t('standards.suggestTitle'),
          }}
        />
      </section>
    );
  }

  const found = await app.getStandardSuggestions.execute({ actor: user, jobId: job.value.id });
  if (!found.ok || found.value.assignment.id !== assignmentId) notFound();
  const { assignment, suggestions } = found.value;
  const suggested = new Map(suggestions.map((s) => [s.questionId, new Set(s.codes)]));
  const book = await app.getStandardsBook.execute({ actor: user });
  const standards = assignment.standards.map(book.describe);

  return (
    <section className="stack">
      {back}
      <h1>{t('standards.suggestTitle')}</h1>
      <p className="muted">{assignment.title}</p>
      <p className="notice">{t('standards.suggestDraftNote')}</p>
      <form
        action={approveStandardsAction}
        className="stack"
        aria-label={t('standards.suggestTitle')}
      >
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="classId" value={classId} />
        <input type="hidden" name="assignmentId" value={assignmentId} />
        {assignment.questions.map((question, index) => {
          const fromAi = suggested.get(question.id) ?? new Set<string>();
          const now = new Set(question.standards);
          return (
            <fieldset key={question.id} className="stack">
              <legend>{t('questions.question', { number: index + 1 })}</legend>
              <p>{question.prompt}</p>
              <input type="hidden" name="question" value={question.id} />
              {fromAi.size === 0 ? <p className="muted">{t('standards.suggestNone')}</p> : null}
              {standards.map((info) => (
                <label key={info.code} className="checkbox">
                  <input
                    type="checkbox"
                    name={`tag.${question.id}`}
                    value={info.code}
                    defaultChecked={fromAi.has(info.code) || now.has(info.code)}
                  />{' '}
                  {info.code}
                  {fromAi.has(info.code) ? (
                    <span className="badge">{t('standards.suggestBadge')}</span>
                  ) : null}
                  {info.description === null ? null : (
                    <span className="muted"> · {info.description}</span>
                  )}
                </label>
              ))}
            </fieldset>
          );
        })}
        <p>
          <button type="submit" className="button">
            {t('standards.suggestApprove')}
          </button>
        </p>
      </form>
    </section>
  );
}
