import type { GrowthGoal, MaterialReview, Reflection, TryNextIdea } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  deleteGoalAction,
  deleteReflectionAction,
  deleteReviewAction,
  retryCoachingAction,
  setGoalStatusAction,
  setIdeaAction,
} from '../app/_lib/growth-actions.ts';
import { GrowthButton } from './growth-forms.tsx';

/** A day with no time (a target date) in the page's language. */
export const formatDay = (day: string, locale: Locale): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(`${day}T12:00:00Z`),
  );

/** One goal: its focus and status, with the changes that make sense for it. */
export function GoalCard(props: { readonly locale: Locale; readonly goal: GrowthGoal }) {
  const { locale, goal } = props;
  const t = createTranslator(locale);
  const values = { locale, goalId: goal.id };
  const status = (next: GrowthGoal['status'], label: string) => (
    <GrowthButton action={setGoalStatusAction} values={{ ...values, status: next }} label={label} />
  );
  return (
    <li className={`card growth-goal is-${goal.status}`} data-testid="growth-goal">
      <div className="growth-goal-head">
        <strong className="growth-goal-title">{goal.title}</strong>
        <span className={`growth-status is-${goal.status}`}>
          {t(`skills.growthStatus_${goal.status}`)}
        </span>
      </div>
      <p className="growth-goal-meta">
        <span className="growth-focus">{t(`skills.growthFocus_${goal.focus}`)}</span>
        {goal.targetDate === null ? null : (
          <span className="muted small">
            {t('skills.growthGoalBy', { date: formatDay(goal.targetDate, locale) })}
          </span>
        )}
      </p>
      <div className="growth-actions">
        {goal.status === 'active' ? (
          <>
            {status('achieved', t('skills.growthMarkAchieved'))}
            {status('set_aside', t('skills.growthSetAside'))}
          </>
        ) : (
          status('active', t('skills.growthMakeActive'))
        )}
        <GrowthButton
          action={deleteGoalAction}
          values={values}
          label={t('skills.growthDelete')}
          tone="danger"
        />
      </div>
    </li>
  );
}

/** The teacher's saved strategies, those still to try first. */
export function TryNextList(props: {
  readonly locale: Locale;
  readonly ideas: readonly TryNextIdea[];
  readonly languageOf: (reflectionId: string) => string;
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  if (props.ideas.length === 0) return <p className="muted">{t('skills.growthTryNextNone')}</p>;
  return (
    <ul className="growth-try-next">
      {props.ideas.map((idea) => {
        const values = {
          locale,
          reflectionId: idea.reflectionId,
          index: String(idea.index),
        };
        return (
          <li
            key={`${idea.reflectionId}-${String(idea.index)}`}
            className={`growth-idea is-${idea.state}`}
            data-testid="growth-idea"
          >
            <div className="stack" lang={props.languageOf(idea.reflectionId)}>
              <strong>{idea.strategy.name}</strong>
              <span className="muted small">{idea.strategy.how}</span>
            </div>
            <div className="growth-actions">
              {idea.state === 'saved' ? (
                <GrowthButton
                  action={setIdeaAction}
                  values={{ ...values, state: 'done' }}
                  label={t('skills.growthMarkTried')}
                />
              ) : (
                <span className="growth-status is-achieved">{t('skills.growthTried')}</span>
              )}
              <GrowthButton
                action={setIdeaAction}
                values={{ ...values, state: 'none' }}
                label={t('skills.growthRemove')}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** A reflection: the teacher's answers and the coach's reply, with its ideas to save. */
export function ReflectionCard(props: {
  readonly locale: Locale;
  readonly reflection: Reflection;
  readonly planTitle: string | null;
  readonly goalTitle: string | null;
  readonly when: string;
}) {
  const { locale, reflection } = props;
  const t = createTranslator(locale);
  const ref = { locale, reflectionId: reflection.id };
  const answers = [
    ['skills.growthWentWell', reflection.answers.wentWell],
    ['skills.growthDidnt', reflection.answers.didnt],
    ['skills.growthTryNextAnswer', reflection.answers.tryNext],
  ] as const;
  const { coaching } = reflection;
  return (
    <article
      id={`reflection-${reflection.id}`}
      className="card stack growth-entry growth-reflection"
      data-testid="growth-reflection"
      aria-labelledby={`reflection-${reflection.id}-heading`}
    >
      <header className="growth-entry-head">
        <span className="growth-kind">{t('skills.growthKind_reflection')}</span>
        <h3 id={`reflection-${reflection.id}-heading`}>{props.when}</h3>
        {props.planTitle === null ? null : (
          <span className="muted small">{t('skills.growthOnPlan', { plan: props.planTitle })}</span>
        )}
        {props.goalTitle === null ? null : <span className="growth-focus">{props.goalTitle}</span>}
      </header>
      <details className="growth-answers">
        <summary>{t('skills.growthYourAnswers')}</summary>
        <dl>
          {answers
            .filter(([, text]) => text !== '')
            .map(([key, text]) => (
              <div key={key}>
                <dt>{t(key)}</dt>
                <dd>{text}</dd>
              </div>
            ))}
        </dl>
      </details>
      {coaching === null ? (
        reflection.coachingStatus === 'failed' ? (
          <div className="growth-status-line" role="status">
            <span>{t('skills.growthFailed')}</span>
            <GrowthButton
              action={retryCoachingAction}
              values={ref}
              label={t('skills.growthRetry')}
            />
          </div>
        ) : (
          <p className="muted" role="status">
            {t('skills.growthWaiting')}
          </p>
        )
      ) : (
        <div className="stack growth-coaching" lang={reflection.language}>
          <p className="hint ai-hint">{t('skills.growthAiNote')}</p>
          <section aria-label={t('skills.growthStrengths')}>
            <h4>{t('skills.growthStrengths')}</h4>
            <ul className="growth-strengths">
              {coaching.strengths.map((strength) => (
                <li key={strength}>{strength}</li>
              ))}
            </ul>
          </section>
          <section aria-label={t('skills.growthStrategies')}>
            <h4>{t('skills.growthStrategies')}</h4>
            <ol className="growth-strategies">
              {coaching.strategies.map((strategy, index) => {
                const idea = reflection.ideas[index] ?? 'none';
                return (
                  <li key={String(index)} className="growth-strategy" data-testid="growth-strategy">
                    <div className="stack">
                      <strong>{strategy.name}</strong>
                      <span>{strategy.how}</span>
                    </div>
                    {idea === 'none' ? (
                      <GrowthButton
                        action={setIdeaAction}
                        values={{ ...ref, index: String(index), state: 'saved' }}
                        label={t('skills.growthSaveIdea')}
                      />
                    ) : (
                      <span
                        className={`growth-status ${idea === 'done' ? 'is-achieved' : 'is-active'}`}
                      >
                        {idea === 'done' ? t('skills.growthTried') : t('skills.growthSaved')}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
          <p className="growth-next-step">
            <strong>{t('skills.growthNextStep')}:</strong> {coaching.nextStep}
          </p>
        </div>
      )}
      <div className="growth-actions">
        <GrowthButton
          action={deleteReflectionAction}
          values={ref}
          label={t('skills.growthDelete')}
          tone="danger"
        />
      </div>
    </article>
  );
}

/** A plan review: the summary, then every checklist point as strong or to improve. */
export function ReviewCard(props: {
  readonly locale: Locale;
  readonly review: MaterialReview;
  readonly when: string;
}) {
  const { locale, review } = props;
  const t = createTranslator(locale);
  const plan = review.planTitle === '' ? t('skills.growthUntitledPlan') : review.planTitle;
  return (
    <article
      id={`review-${review.id}`}
      className="card stack growth-entry growth-review"
      data-testid="growth-review"
      aria-labelledby={`review-${review.id}-heading`}
    >
      <header className="growth-entry-head">
        <span className="growth-kind">{t('skills.growthKind_review')}</span>
        <h3 id={`review-${review.id}-heading`}>{t('skills.growthReviewOf', { plan })}</h3>
        <span className="muted small">{props.when}</span>
      </header>
      <p className="hint ai-hint">{t('skills.growthAiNote')}</p>
      <div className="stack" lang={review.language}>
        <p>{review.content.summary}</p>
        <ul className="growth-checklist">
          {review.content.items.map((item) => (
            <li
              key={item.criterion}
              className={`growth-check is-${item.rating}`}
              data-testid="growth-check"
            >
              <div className="growth-check-head">
                <strong lang={locale}>{t(`skills.growthCriterion_${item.criterion}`)}</strong>
                <span className={`growth-rating is-${item.rating}`} lang={locale}>
                  {t(`skills.growthRating_${item.rating}`)}
                </span>
              </div>
              <p className="small">{item.note}</p>
              {item.suggestion === null ? null : (
                <p className="small growth-suggestion">
                  <strong lang={locale}>{t('skills.growthSuggestion')}:</strong> {item.suggestion}
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="growth-actions">
        <GrowthButton
          action={deleteReviewAction}
          values={{ locale, reviewId: review.id }}
          label={t('skills.growthDelete')}
          tone="danger"
        />
      </div>
    </article>
  );
}
