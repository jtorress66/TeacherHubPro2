import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { adaptableGameText, type JobId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { ApproveGameAdaptationForm } from '../../../../../../../components/game-adaptation-forms.tsx';
import { JobProgress } from '../../../../../../../components/job-progress.tsx';
import { getAppContainer } from '../../../../../../../container.ts';
import { requireUser } from '../../../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; gameId: string; jobId: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/**
 * Learning differences: waits for the AI, then shows its version of the game beside the original,
 * every line editable, with the students who play it ticked from their supports. Nothing is
 * saved, and no student plays it, before the teacher approves.
 */
export default async function GameVersionPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { gameId, jobId } = await props.params;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const app = getAppContainer();
  const job = await app.getJob.execute({ actor: user, jobId: jobId as JobId });
  if (!job.ok) notFound();
  const gameHref = `/${locale}/app/games/${gameId}`;
  const back = (
    <p>
      <Link href={`${gameHref}#versions-heading`}>← {t('skills.gameVersionsBack')}</Link>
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
          retryHref={`${gameHref}#versions-heading`}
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

  const found = await app.getGameAdaptationDraft.execute({ actor: user, jobId: job.value.id });
  if (!found.ok || found.value.game.id !== gameId) notFound();
  const draft = found.value;
  const original = adaptableGameText(draft.game);
  const adapted = new Map(draft.text.items.map((item) => [item.index, item]));
  const suggested = new Set<string>(draft.suggested);
  const areas = draft.areas.map((area) => t(`skills.supportArea_${area}`)).join(', ');

  return (
    <section className="stack">
      {back}
      <h1>{t('skills.versionsReview')}</h1>
      <p className="muted">
        {draft.game.title} · {t('skills.versionsFor', { areas })}
      </p>
      {draft.current && original !== null ? (
        <>
          <p className="notice">{t('skills.gameVersionsDraftNote')}</p>
          <ApproveGameAdaptationForm
            locale={locale}
            gameId={gameId}
            jobId={job.value.id}
            sentences={original.kind === 'sentences'}
            items={original.items.map((item) => ({
              index: item.index,
              original: item,
              adapted: adapted.get(item.index) ?? item,
            }))}
            students={draft.students.map((student) => ({
              id: student.id,
              name: `${student.lastName}, ${student.firstName}`,
              suggested: suggested.has(student.id),
            }))}
          />
        </>
      ) : (
        <p role="status" className="notice">
          {t('skills.gameVersionsChanged')}
        </p>
      )}
    </section>
  );
}
