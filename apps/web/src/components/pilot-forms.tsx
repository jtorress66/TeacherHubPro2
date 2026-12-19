'use client';

import { useActionState } from 'react';
import { pilotGoalKinds, pilotGoalUnits, targetField } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  createPilotAction,
  setPilotLessonAction,
  type PilotFormState,
} from '../app/_lib/pilot-actions.ts';
import { prefill } from '../server/form-values.ts';
import { Field, FormAlert, Submit } from './forms.tsx';
import { Checks, Hidden, TextArea } from './form-fields.tsx';

const initial: PilotFormState = {};

/** A one-click action (finish, delete): a button that shows why it was refused, if it was. */
export function PilotButton(props: {
  readonly action: (state: PilotFormState, data: FormData) => Promise<PilotFormState>;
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

/** The pilot's name, dates, classes (none ticked means all) and up to three goals with targets. */
export function NewPilotForm(props: {
  readonly locale: Locale;
  readonly classes: readonly { readonly id: string; readonly name: string }[];
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(createPilotAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  const own = [
    'name',
    'startDate',
    'endDate',
    'classIds',
    'goals',
    ...pilotGoalKinds.map(targetField),
  ];
  const general = Object.entries(errors).find(([field]) => !own.includes(field))?.[1];
  const className = new Map(props.classes.map((c) => [c.id, c.name]));
  return (
    <form
      action={action}
      className="card stack pilot-form"
      aria-labelledby="pilot-setup-heading"
      key={sent.key}
      noValidate
    >
      <Hidden values={{ locale }} />
      <h2 id="pilot-setup-heading">{t('skills.pilotSetupTitle')}</h2>
      <FormAlert message={general} />
      <Field
        id="pilot-name"
        name="name"
        label={t('skills.pilotName')}
        defaultValue={sent.text('name')}
        error={errors.name}
      />
      <div className="pilot-dates">
        <Field
          id="pilot-start"
          name="startDate"
          type="date"
          label={t('skills.pilotStart')}
          defaultValue={sent.text('startDate')}
          error={errors.startDate}
        />
        <Field
          id="pilot-end"
          name="endDate"
          type="date"
          label={t('skills.pilotEnd')}
          hint={t('skills.pilotEndHint')}
          defaultValue={sent.text('endDate')}
          error={errors.endDate}
        />
      </div>
      {props.classes.length === 0 ? null : (
        <div className="stack pilot-classes">
          <Checks
            legend={t('skills.pilotClassesTitle')}
            name="classIds"
            values={props.classes.map((c) => c.id)}
            chosen={sent.all('classIds')}
            label={(id) => className.get(id) ?? id}
            error={errors.classIds}
            chips
          />
          <p className="hint">{t('skills.pilotClassesHint')}</p>
        </div>
      )}
      <fieldset className="pilot-goals">
        <legend>{t('skills.pilotGoalsLegend')}</legend>
        {errors.goals ? <p className="field-error">{errors.goals}</p> : null}
        {pilotGoalKinds.map((kind) => {
          const unit = pilotGoalUnits[kind];
          const goal = t(`skills.pilotGoal_${kind}`);
          return (
            <div key={kind} className="pilot-goal-choice">
              <label className="checkbox">
                <input
                  type="checkbox"
                  name="goal"
                  value={kind}
                  defaultChecked={sent.all('goal').includes(kind)}
                />{' '}
                <span>
                  <strong>{goal}</strong>
                  <span className="hint">{t(`skills.pilotGoalHow_${kind}`)}</span>
                </span>
              </label>
              <Field
                id={`pilot-${targetField(kind)}`}
                name={targetField(kind)}
                type="number"
                min={1}
                {...(unit === 'percent' ? { max: 100 } : {})}
                label={t('skills.pilotTargetLabel', { goal })}
                hint={t(`skills.pilotTargetHint_${unit}`)}
                defaultValue={sent.text(targetField(kind))}
                error={errors[targetField(kind)]}
              />
            </div>
          );
        })}
      </fieldset>
      <div>
        <Submit label={t('skills.pilotCreate')} />
      </div>
    </form>
  );
}

/** "What we learned" on a finished pilot, in the school's own words. */
export function PilotLessonForm(props: {
  readonly locale: Locale;
  readonly pilotId: string;
  readonly lesson: string | null;
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(setPilotLessonAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors ?? {};
  return (
    <form action={action} className="stack pilot-lesson-form" key={sent.key} noValidate>
      <Hidden values={{ locale, pilotId: props.pilotId }} />
      <TextArea
        id={`pilot-lesson-${props.pilotId}`}
        name="lesson"
        label={t('skills.pilotLesson')}
        hint={t('skills.pilotLessonHint')}
        defaultValue={sent.text('lesson', props.lesson)}
        error={errors.lesson ?? errors.pilot}
      />
      <div>
        <Submit label={t('skills.pilotLessonSave')} />
      </div>
    </form>
  );
}
