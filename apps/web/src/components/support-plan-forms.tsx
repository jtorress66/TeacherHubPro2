'use client';

import { useActionState } from 'react';
import {
  activityMinutesRange,
  supportMaterials,
  supportOutcomes,
  type SupportLevel,
  type SupportOutcome,
  type SupportPlanDraft,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import type { LiveFormState } from '../app/_lib/live-actions.ts';
import {
  approveSupportPlanAction,
  draftSupportPlanAction,
  recordOutcomeAction,
} from '../app/_lib/support-plan-actions.ts';
import { prefill } from '../server/form-values.ts';
import type { SupportPlanDraftView } from '@thp/application';
import { activityRows, supportField } from '../server/support-plan-form.ts';
import { Field, FormAlert, Submit } from './forms.tsx';
import { Checks, Hidden, TextArea } from './form-fields.tsx';

const initial: LiveFormState = {};

interface Group {
  readonly locale: Locale;
  readonly classId: string;
  readonly standard: string;
  readonly level: SupportLevel;
}

const groupValues = (group: Group) => ({
  locale: group.locale,
  classId: group.classId,
  standard: group.standard,
  level: group.level,
});

/** TeacherHubPro 2.0: asks the AI for a support plan for one skill group. */
export function DraftSupportPlanForm(props: Group) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(draftSupportPlanAction, initial);
  const label = `${t('skills.planDraft')}: ${t(`skills.group_${props.level}`)}`;
  return (
    <form action={action} className="support-plan-draft" noValidate aria-label={label}>
      <Hidden values={groupValues(props)} />
      <FormAlert message={state.errors?.form} />
      <Submit label={t('skills.planDraft')} />
    </form>
  );
}

/**
 * The supports the AI suggests for the skill, each with its reason and the group's students to
 * tick. Nobody is ticked to start with; a student who has it already is only shown.
 */
function SuggestedSupports(props: {
  readonly locale: Locale;
  readonly level: SupportLevel;
  readonly supports: SupportPlanDraft['supports'];
  readonly members: SupportPlanDraftView['members'];
  readonly chosen: (field: string) => readonly string[];
  readonly error: string | undefined;
}) {
  const t = createTranslator(props.locale);
  if (props.supports.length === 0) {
    // Say why there is nothing to tick, instead of leaving the teacher to look for it.
    return (
      <section className="stack plan-supports" aria-labelledby="plan-supports-heading">
        <h2 id="plan-supports-heading">{t('skills.planSupports')}</h2>
        <p className="hint">
          {t(
            props.level === 'demonstrated'
              ? 'skills.planSupportsEnrichment'
              : 'skills.planSupportsNone',
          )}
        </p>
      </section>
    );
  }
  return (
    <section className="stack plan-supports" aria-labelledby="plan-supports-heading">
      <h2 id="plan-supports-heading">{t('skills.planSupports')}</h2>
      <p className="hint">{t('skills.planSupportsHint')}</p>
      <div className="plan-support-list">
        {props.supports.map(({ support, reason }) => {
          const name = t(`skills.support_${support}`);
          const field = supportField(support);
          const has = props.members.filter((member) => member.supports.includes(support));
          const others = props.members.filter((member) => !member.supports.includes(support));
          return (
            <article key={support} className="plan-support" data-testid={`suggested-${support}`}>
              <h3>{name}</h3>
              <p>{reason}</p>
              <p className="hint small">{t(`skills.supportHint_${support}`)}</p>
              {others.length === 0 ? null : (
                <fieldset className="toggle-chips">
                  <legend>{t('skills.planSupportWho', { support: name })}</legend>
                  {others.map((member) => (
                    <label key={member.id} className="toggle-chip">
                      <input
                        type="checkbox"
                        name={field}
                        value={member.id}
                        defaultChecked={props.chosen(field).includes(member.id)}
                      />
                      <span>{member.name}</span>
                    </label>
                  ))}
                </fieldset>
              )}
              {has.length === 0 ? null : (
                <p className="hint">
                  {t('skills.planSupportHas', { names: has.map((m) => m.name).join(', ') })}
                </p>
              )}
            </article>
          );
        })}
      </div>
      {props.error === undefined ? null : <p className="field-error">{props.error}</p>}
    </section>
  );
}

/**
 * The AI's draft as an editable form. The teacher changes any part and approves it; a refused
 * form comes back with what they sent and the problem under its field.
 */
export function SupportPlanForm(
  props: Group & {
    readonly draft: SupportPlanDraft;
    readonly members: SupportPlanDraftView['members'];
    readonly reviewDate: string;
  },
) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(approveSupportPlanAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  const { draft } = props;
  return (
    <form
      key={sent.key}
      action={action}
      className="stack card plan-form"
      noValidate
      aria-label={t('skills.planTitle')}
    >
      <Hidden values={groupValues(props)} />
      <FormAlert message={errors?.form ?? errors?.students} />
      <Field
        name="goal"
        label={t('skills.planGoal')}
        defaultValue={sent.text('goal', draft.goal)}
        error={errors?.goal}
      />
      <TextArea
        id="strategy"
        name="strategy"
        rows={4}
        label={t('skills.planStrategy')}
        defaultValue={sent.text('strategy', draft.strategy)}
        error={errors?.strategy}
      />
      <fieldset className="stack" aria-describedby="activities-hint">
        <legend>{t('skills.planActivities')}</legend>
        <p id="activities-hint" className="hint">
          {t('skills.planActivitiesHint')}
        </p>
        {activityRows(draft.activities, state.values).map((row, index) => (
          <div key={index} className="activity-row">
            <span className="activity-number" aria-hidden="true">
              {index + 1}
            </span>
            <Field
              id={`activity-text-${String(index)}`}
              name="activityText"
              label={t('skills.planActivity', { number: index + 1 })}
              defaultValue={row.text}
            />
            <Field
              id={`activity-minutes-${String(index)}`}
              name="activityMinutes"
              type="number"
              min={activityMinutesRange.min}
              max={activityMinutesRange.max}
              label={t('skills.planMinutes')}
              defaultValue={row.minutes}
            />
          </div>
        ))}
        {errors?.activities ? <p className="field-error">{errors.activities}</p> : null}
      </fieldset>
      <Checks
        chips
        legend={t('skills.planMaterials')}
        name="materials"
        values={supportMaterials}
        chosen={sent.all('materials', draft.materials)}
        label={(material) => t(`skills.planMaterial_${material}`)}
        error={errors?.materials}
      />
      <SuggestedSupports
        locale={props.locale}
        level={props.level}
        supports={draft.supports}
        members={props.members}
        chosen={(field) => sent.all(field)}
        error={errors?.supports}
      />
      <TextArea
        id="check"
        name="check"
        label={t('skills.planCheck')}
        defaultValue={sent.text('check', draft.check)}
        error={errors?.check}
      />
      <Field
        name="reviewDate"
        type="date"
        label={t('skills.planReviewDate')}
        hint={t('skills.planReviewHint')}
        defaultValue={sent.text('reviewDate', props.reviewDate)}
        error={errors?.reviewDate}
      />
      <div className="sticky-actions">
        <Submit label={t('skills.planApprove')} />
      </div>
    </form>
  );
}

/** "Did it work?": the teacher's verdict on an approved plan, with an optional note. */
export function OutcomeForm(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly planId: string;
  readonly outcome: SupportOutcome | null;
  readonly note: string | null;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(recordOutcomeAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  const chosen = sent.text('outcome', props.outcome ?? '');
  return (
    <form key={sent.key} action={action} className="stack" aria-label={t('skills.outcomeTitle')}>
      <Hidden values={{ locale: props.locale, classId: props.classId, planId: props.planId }} />
      <FormAlert message={errors?.form} />
      <fieldset className="toggle-chips">
        <legend>{t('skills.outcomeTitle')}</legend>
        {supportOutcomes.map((outcome) => (
          <label key={outcome} className={`toggle-chip outcome-choice outcome-choice-${outcome}`}>
            <input
              type="radio"
              name="outcome"
              value={outcome}
              defaultChecked={chosen === outcome}
            />
            <span>{t(`skills.outcome_${outcome}`)}</span>
          </label>
        ))}
        {errors?.outcome ? <p className="field-error">{errors.outcome}</p> : null}
      </fieldset>
      <TextArea
        id={`outcome-note-${props.planId}`}
        name="note"
        rows={2}
        label={t('skills.outcomeNote')}
        defaultValue={sent.text('note', props.note ?? '')}
        error={errors?.outcomeNote}
      />
      <Submit label={t('skills.outcomeSave')} />
    </form>
  );
}
