'use client';

import { useActionState } from 'react';
import { growthFoci } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  createGoalAction,
  requestReviewAction,
  writeReflectionAction,
  type GrowthFormState,
} from '../app/_lib/growth-actions.ts';
import { prefill } from '../server/form-values.ts';
import { Field, FormAlert, Submit } from './forms.tsx';
import { Hidden, Select, TextArea, type Option } from './form-fields.tsx';

const initial: GrowthFormState = {};

/** The form's message for a field that has no input of its own. */
const generalError = (
  errors: GrowthFormState['errors'],
  own: readonly string[],
): string | undefined => Object.entries(errors ?? {}).find(([field]) => !own.includes(field))?.[1];

/** A one-click action (mark, save, delete): a button that shows why it was refused, if it was. */
export function GrowthButton(props: {
  readonly action: (state: GrowthFormState, data: FormData) => Promise<GrowthFormState>;
  readonly values: Readonly<Record<string, string>>;
  readonly label: string;
  readonly tone?: 'danger';
}) {
  const [state, action] = useActionState(props.action, initial);
  const error = Object.values(state.errors ?? {})[0];
  return (
    <form action={action} className="growth-button">
      <Hidden values={props.values} />
      <Submit label={props.label} {...(props.tone === undefined ? {} : { tone: props.tone })} />
      <FormAlert message={error} />
    </form>
  );
}

/** A goal: its words, its focus and an optional target date. */
export function NewGoalForm(props: { readonly locale: Locale }) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(createGoalAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  const foci: Option[] = growthFoci.map((focus) => ({
    id: focus,
    name: t(`skills.growthFocus_${focus}`),
  }));
  return (
    <form
      action={action}
      className="card stack growth-form"
      aria-label={t('skills.growthGoalNew')}
      key={sent.key}
      noValidate
    >
      <Hidden values={{ locale }} />
      <h3>{t('skills.growthGoalNew')}</h3>
      <FormAlert message={generalError(errors, ['title', 'focus', 'targetDate'])} />
      <Field
        id="growth-goal-title"
        name="title"
        label={t('skills.growthGoalTitle')}
        hint={t('skills.growthGoalTitleHint')}
        defaultValue={sent.text('title')}
        error={errors.title}
      />
      <Select
        id="growth-goal-focus"
        name="focus"
        label={t('skills.growthGoalFocus')}
        options={foci}
        defaultValue={sent.text('focus', 'questioning')}
        error={errors.focus}
      />
      <Field
        id="growth-goal-target"
        name="targetDate"
        type="date"
        label={t('skills.growthGoalTarget')}
        defaultValue={sent.text('targetDate')}
        error={errors.targetDate}
      />
      <div>
        <Submit label={t('skills.growthGoalAdd')} />
      </div>
    </form>
  );
}

/** Sets a goal from an idea in the teacher's class results, in one click. */
export function SuggestedGoalForm(props: {
  readonly locale: Locale;
  readonly title: string;
  readonly focus: string;
}) {
  const t = createTranslator(props.locale);
  return (
    <GrowthButton
      action={createGoalAction}
      values={{ locale: props.locale, title: props.title, focus: props.focus, targetDate: '' }}
      label={t('skills.growthIdeaUse')}
    />
  );
}

/** Three short answers about a lesson, optionally tied to a plan and a goal. */
export function ReflectionForm(props: {
  readonly locale: Locale;
  readonly plans: readonly Option[];
  readonly goals: readonly Option[];
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(writeReflectionAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  const own = ['wentWell', 'didnt', 'tryNext', 'lessonPlanId', 'goalId'];
  return (
    <form
      action={action}
      className="card stack growth-form"
      aria-labelledby="growth-reflect-heading"
      key={sent.key}
      noValidate
    >
      <Hidden values={{ locale }} />
      <h2 id="growth-reflect-heading">{t('skills.growthReflect')}</h2>
      <FormAlert message={generalError(errors, own)} />
      <div className="growth-pair">
        <Select
          id="growth-reflect-plan"
          name="lessonPlanId"
          label={t('skills.growthReflectPlan')}
          options={props.plans}
          empty={t('skills.growthNone')}
          defaultValue={sent.text('lessonPlanId')}
          error={errors.lessonPlanId}
        />
        <Select
          id="growth-reflect-goal"
          name="goalId"
          label={t('skills.growthReflectGoal')}
          options={props.goals}
          empty={t('skills.growthNone')}
          defaultValue={sent.text('goalId')}
          error={errors.goalId}
        />
      </div>
      <p className="hint growth-names-hint" id="growth-names-hint">
        {t('skills.growthNamesHint')}
      </p>
      <TextArea
        id="growth-went-well"
        name="wentWell"
        label={t('skills.growthWentWell')}
        defaultValue={sent.text('wentWell')}
        error={errors.wentWell}
        rows={3}
      />
      <TextArea
        id="growth-didnt"
        name="didnt"
        label={t('skills.growthDidnt')}
        defaultValue={sent.text('didnt')}
        error={errors.didnt}
        rows={3}
      />
      <TextArea
        id="growth-try-next-answer"
        name="tryNext"
        label={t('skills.growthTryNextAnswer')}
        defaultValue={sent.text('tryNext')}
        error={errors.tryNext}
        rows={2}
      />
      <div>
        <Submit label={t('skills.growthReflectSubmit')} />
      </div>
    </form>
  );
}

/** Picks one of the teacher's plans for the coach to review. */
export function ReviewForm(props: { readonly locale: Locale; readonly plans: readonly Option[] }) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(requestReviewAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  return (
    <form
      action={action}
      className="card stack growth-form"
      aria-labelledby="growth-review-heading"
      key={sent.key}
      noValidate
    >
      <Hidden values={{ locale }} />
      <h2 id="growth-review-heading">{t('skills.growthReview')}</h2>
      <p className="hint">{t('skills.growthReviewHint')}</p>
      <FormAlert message={generalError(errors, ['lessonPlanId', 'plan'])} />
      {props.plans.length === 0 ? (
        <p className="muted">{t('skills.growthReviewNoPlans')}</p>
      ) : (
        <>
          <Select
            id="growth-review-plan"
            name="lessonPlanId"
            label={t('skills.growthReviewPlan')}
            options={props.plans}
            defaultValue={sent.text('lessonPlanId')}
            error={errors.lessonPlanId ?? errors.plan}
          />
          <div>
            <Submit label={t('skills.growthReviewSubmit')} />
          </div>
        </>
      )}
    </form>
  );
}
