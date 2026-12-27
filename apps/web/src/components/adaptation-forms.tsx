'use client';

import { useActionState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  approveAdaptationAction,
  requestAdaptationAction,
} from '../app/_lib/assignment-version-actions.ts';
import type { LiveFormState } from '../app/_lib/live-actions.ts';
import { BoldField } from './bold-field.tsx';
import { FormAlert, Submit } from './forms.tsx';
import { Hidden } from './form-fields.tsx';
import { SupportAreasSwitch } from './support-areas-switch.tsx';

const initial: LiveFormState = {};

/** Learning differences: asks the AI for a version of the assignment written for areas of need. */
export function RequestAdaptationForm(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly assignmentId: string;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(requestAdaptationAction, initial);
  return (
    <form action={action} className="stack" noValidate aria-label={t('skills.versionsCreate')}>
      <Hidden
        values={{ locale: props.locale, classId: props.classId, assignmentId: props.assignmentId }}
      />
      <FormAlert message={state.errors?.form} />
      <SupportAreasSwitch locale={props.locale} chosen={[]} />
      <Submit label={t('skills.versionsCreate')} />
    </form>
  );
}

/** One question's wording: the original beside the adapted text the teacher may edit. */
export interface QuestionPair {
  readonly id: string;
  readonly number: number;
  readonly original: {
    readonly prompt: string;
    readonly instructions: string | null;
    readonly options: readonly string[];
  };
  readonly adapted: {
    readonly prompt: string;
    readonly instructions: string | null;
    readonly options: readonly string[];
  };
}

const letter = (index: number) => String.fromCharCode(65 + index);

/**
 * The AI's draft beside the original, every adapted line editable, and the students who get it
 * (ticked from their supports). Nothing is saved before the teacher approves.
 */
export function ApproveAdaptationForm(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly assignmentId: string;
  readonly jobId: string;
  readonly instructions: { readonly original: string | null; readonly adapted: string | null };
  readonly questions: readonly QuestionPair[];
  readonly hasMatching: boolean;
  readonly students: readonly {
    readonly id: string;
    readonly name: string;
    readonly suggested: boolean;
  }[];
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(approveAdaptationAction, initial);
  return (
    <form action={action} className="stack" noValidate aria-label={t('skills.versionsReview')}>
      <Hidden
        values={{
          locale: props.locale,
          classId: props.classId,
          assignmentId: props.assignmentId,
          jobId: props.jobId,
        }}
      />
      <FormAlert message={state.errors?.form} />
      <p className="hint">{t('skills.versionsBoldHint')}</p>
      <div className="version-pair">
        <div className="version-original">
          <span className="version-label">{t('skills.versionsOriginal')}</span>
          <p className="pre-line">{props.instructions.original ?? '—'}</p>
        </div>
        <div className="version-adapted stack-tight">
          <span className="version-label" aria-hidden="true">
            {t('skills.versionsInstructions')}
          </span>
          <BoldField
            name="instructions"
            label={t('skills.versionsInstructions')}
            text={props.instructions.adapted ?? ''}
            multiline
            boldLabel={t('skills.versionsBold')}
          />
        </div>
      </div>
      {props.questions.map((question) => (
        <fieldset key={question.id} className="version-question stack">
          <legend>{t('skills.versionsPrompt', { number: question.number })}</legend>
          <input type="hidden" name="question" value={question.id} />
          <div className="version-pair">
            <div className="version-original stack-tight">
              <span className="version-label">{t('skills.versionsOriginal')}</span>
              <p className="pre-line">{question.original.prompt}</p>
              {question.original.instructions === null ? null : (
                <p className="hint pre-line">{question.original.instructions}</p>
              )}
              {question.original.options.length === 0 ? null : (
                <ol className="version-options" type="A">
                  {question.original.options.map((option, i) => (
                    <li key={i}>{option}</li>
                  ))}
                </ol>
              )}
            </div>
            <div className="version-adapted stack-tight">
              <span className="version-label">{t('skills.versionsAdapted')}</span>
              <BoldField
                name={`prompt.${question.id}`}
                label={t('skills.versionsPrompt', { number: question.number })}
                text={question.adapted.prompt}
                multiline
                boldLabel={t('skills.versionsBold')}
              />
              <div className="stack-tight">
                <span className="hint small" aria-hidden="true">
                  {t('skills.versionsQuestionInstructions', { number: question.number })}
                </span>
                <BoldField
                  name={`instructions.${question.id}`}
                  label={t('skills.versionsQuestionInstructions', { number: question.number })}
                  text={question.adapted.instructions ?? ''}
                  multiline
                />
              </div>
              {question.adapted.options.map((option, i) => (
                <div key={i} className="stack-tight">
                  <span className="hint small" aria-hidden="true">
                    {t('skills.versionsChoice', { number: question.number, letter: letter(i) })}
                  </span>
                  <BoldField
                    name={`option.${question.id}`}
                    label={t('skills.versionsChoice', {
                      number: question.number,
                      letter: letter(i),
                    })}
                    text={option}
                  />
                </div>
              ))}
            </div>
          </div>
        </fieldset>
      ))}
      {props.hasMatching ? <p className="hint">{t('skills.versionsMatchingKept')}</p> : null}
      <fieldset className="stack" aria-describedby="versions-who-hint">
        <legend>{t('skills.versionsWho')}</legend>
        <p id="versions-who-hint" className="hint">
          {t('skills.versionsWhoHint')}
        </p>
        <div className="support-switch-options">
          {props.students.map((student) => (
            <label key={student.id} className="checkbox">
              <input
                type="checkbox"
                name="student"
                value={student.id}
                defaultChecked={student.suggested}
              />{' '}
              {student.name}
              {student.suggested ? (
                <span className="chip support-page-chip">{t('skills.versionsSuggested')}</span>
              ) : null}
            </label>
          ))}
        </div>
      </fieldset>
      <Submit label={t('skills.versionsApprove')} />
    </form>
  );
}
