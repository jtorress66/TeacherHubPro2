import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { coachJobKind } from '@thp/application';
import { goalLimits, type JobId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { JobProgress } from '../../../../components/job-progress.tsx';
import {
  NewGoalForm,
  ReflectionForm,
  ReviewForm,
  SuggestedGoalForm,
} from '../../../../components/growth-forms.tsx';
import {
  GoalCard,
  ReflectionCard,
  ReviewCard,
  TryNextList,
} from '../../../../components/growth-view.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const one = (value: string | string[] | undefined): string =>
  typeof value === 'string' ? value : '';

const steps = [
  'skills.growthStep1',
  'skills.growthStep2',
  'skills.growthStep3',
  'skills.growthStep4',
] as const;

const doneKeys = {
  goal: 'skills.growthDone_goal',
  deleted: 'skills.growthDone_deleted',
  coached: 'skills.growthDone_coached',
  reviewed: 'skills.growthDone_reviewed',
} as const;

const isDone = (value: string): value is keyof typeof doneKeys => value in doneKeys;

/**
 * TeacherHubPro 2.0: the teacher's own growth page. Goals, lesson reflections with the AI
 * coach's reply, plan reviews and a timeline. Private: only the teacher who wrote them sees them.
 */
export default async function GrowthPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const query = await props.searchParams;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const app = getAppContainer();
  const page = `/${locale}/app/growth`;
  const jobId = one(query.job);
  const job =
    jobId === '' ? null : await app.getJob.execute({ actor: user, jobId: jobId as JobId });
  if (job?.ok === true && job.value.status === 'completed') {
    const made = job.value.result as {
      readonly reflectionId?: string;
      readonly reviewId?: string;
    } | null;
    if (made?.reflectionId !== undefined) {
      redirect(`${page}?done=coached#reflection-${made.reflectionId}`);
    }
    if (made?.reviewId !== undefined) redirect(`${page}?done=reviewed#review-${made.reviewId}`);
  }
  const waiting = job?.ok === true && job.value.status !== 'completed' ? job.value : null;
  const found = await app.listGrowth.execute({ actor: user });
  if (!found.ok) notFound();
  const { goals, reflections, reviews, tryNext, suggestions, plans } = found.value;
  const done = one(query.done);
  const day = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: await teacherTimeZone(),
  });
  const planOptions = plans.map((plan) => ({
    id: plan.id,
    name: plan.title ?? t('skills.growthUntitledPlan'),
  }));
  const planTitle = new Map(planOptions.map((plan) => [plan.id as string, plan.name]));
  const goalTitle = new Map(goals.map((goal) => [goal.id as string, goal.title]));
  const active = goals.filter((goal) => goal.status === 'active');
  const languageOf = new Map(reflections.map((r) => [r.id as string, r.language]));
  const timeline = [
    ...goals.map((goal) => ({ at: goal.createdAt, goal })),
    ...reflections.map((reflection) => ({ at: reflection.createdAt, reflection })),
    ...reviews.map((review) => ({ at: review.createdAt, review })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  return (
    <section className="stack growth-page">
      <header className="page-hero card growth-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('skills.growthEyebrow')}</p>
          <h1>{t('skills.growthNav')}</h1>
          <p>{t('skills.growthIntro')}</p>
          <p className="growth-private" data-testid="growth-private">
            {t('skills.growthPrivate')}
          </p>
        </div>
      </header>
      {isDone(done) ? (
        <p className="notice" role="status">
          {t(doneKeys[done])}
        </p>
      ) : null}
      <section className="card stack" aria-labelledby="growth-steps-heading">
        <h2 id="growth-steps-heading">{t('skills.growthStepsTitle')}</h2>
        <ol className="project-steps">
          {steps.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </section>
      <div className="growth-layout">
        <div className="stack growth-main">
          {waiting === null ? null : (
            <div id="growth-wait">
              <JobProgress
                locale={locale}
                jobId={waiting.id}
                retryHref={page}
                labels={{
                  working:
                    waiting.kind === coachJobKind
                      ? t('skills.growthCoachWorking')
                      : t('skills.growthReviewWorking'),
                  failed: t('drafts.failed'),
                  tryAgain: t('drafts.tryAgain'),
                  open: t('skills.growthNav'),
                }}
              />
            </div>
          )}
          <ReflectionForm
            locale={locale}
            plans={planOptions}
            goals={active.map((goal) => ({ id: goal.id, name: goal.title }))}
          />
          <ReviewForm locale={locale} plans={planOptions} />
        </div>
        <aside className="stack growth-side">
          <section id="growth-goals" className="card stack" aria-labelledby="growth-goals-heading">
            <h2 id="growth-goals-heading">{t('skills.growthGoals')}</h2>
            {goals.length === 0 ? (
              <p className="muted">{t('skills.growthGoalNone')}</p>
            ) : (
              <ul className="growth-goals">
                {goals.map((goal) => (
                  <GoalCard key={goal.id} locale={locale} goal={goal} />
                ))}
              </ul>
            )}
            {active.length >= goalLimits.active ? (
              <p className="hint">{t('skills.growthGoalLimit', { count: active.length })}</p>
            ) : (
              <>
                {suggestions.length === 0 ? null : (
                  <section className="stack growth-ideas" aria-labelledby="growth-ideas-heading">
                    <h3 id="growth-ideas-heading">{t('skills.growthIdeas')}</h3>
                    <p className="hint">{t('skills.growthIdeasHint')}</p>
                    <ul className="growth-ideas-list">
                      {suggestions.map((idea) =>
                        idea.kind === 'reteach' ? (
                          <li
                            key={`${idea.classId}-${idea.standard.code}`}
                            data-testid="growth-suggestion"
                          >
                            <p className="small">
                              {t('skills.growthIdeaReteach', {
                                needing: idea.needing,
                                of: idea.of,
                                className: idea.className,
                                code: idea.standard.code,
                              })}
                            </p>
                            <SuggestedGoalForm
                              locale={locale}
                              focus={idea.focus}
                              title={t('skills.growthIdeaReteachGoal', {
                                code: idea.standard.code,
                              })}
                            />
                          </li>
                        ) : (
                          <li key="no-evidence" data-testid="growth-suggestion">
                            <p className="small">{t('skills.growthIdeaNoEvidence')}</p>
                            <SuggestedGoalForm
                              locale={locale}
                              focus={idea.focus}
                              title={t('skills.growthIdeaNoEvidenceGoal')}
                            />
                          </li>
                        ),
                      )}
                    </ul>
                  </section>
                )}
                <NewGoalForm locale={locale} />
              </>
            )}
          </section>
          <section
            id="growth-try-next"
            className="card stack"
            aria-labelledby="growth-try-next-heading"
          >
            <h2 id="growth-try-next-heading">{t('skills.growthTryNext')}</h2>
            <TryNextList
              locale={locale}
              ideas={tryNext}
              languageOf={(id) => languageOf.get(id) ?? locale}
            />
          </section>
        </aside>
      </div>
      <section className="stack" aria-labelledby="growth-timeline-heading">
        <h2 id="growth-timeline-heading">{t('skills.growthTimeline')}</h2>
        {timeline.length === 0 ? (
          <p className="card hint">{t('skills.growthTimelineNone')}</p>
        ) : (
          <div className="stack growth-timeline">
            {timeline.map((entry) =>
              'goal' in entry ? (
                <article
                  key={entry.goal.id}
                  className="card growth-entry growth-goal-entry"
                  data-testid="growth-goal-entry"
                >
                  <header className="growth-entry-head">
                    <span className="growth-kind">{t('skills.growthKind_goal')}</span>
                    <h3>{entry.goal.title}</h3>
                    <span className="growth-focus">
                      {t(`skills.growthFocus_${entry.goal.focus}`)}
                    </span>
                    <span className="muted small">{day.format(entry.at)}</span>
                  </header>
                </article>
              ) : 'reflection' in entry ? (
                <ReflectionCard
                  key={entry.reflection.id}
                  locale={locale}
                  reflection={entry.reflection}
                  when={day.format(entry.at)}
                  planTitle={
                    entry.reflection.lessonPlanId === null
                      ? null
                      : (planTitle.get(entry.reflection.lessonPlanId) ?? null)
                  }
                  goalTitle={
                    entry.reflection.goalId === null
                      ? null
                      : (goalTitle.get(entry.reflection.goalId) ?? null)
                  }
                />
              ) : (
                <ReviewCard
                  key={entry.review.id}
                  locale={locale}
                  review={entry.review}
                  when={day.format(entry.at)}
                />
              ),
            )}
          </div>
        )}
      </section>
    </section>
  );
}
