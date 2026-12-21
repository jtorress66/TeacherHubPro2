'use client';

import { useActionState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  approveAdaptationAction,
  requestAdaptationAction,
} from '../app/_lib/assignment-version-actions.ts';
import type { LiveFormState } from '../app/_lib/live-actions.ts';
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
      <div className="version-pair">
        <div className="version-original">
          <span className="version-label">{t('skills.versionsOriginal')}</span>
          <p className="pre-line">{props.instructions.original ?? '—'}</p>
        </div>
        <label className="version-adapted stack-tight">
          <span className="version-label">{t('skills.versionsInstructions')}</span>
          <textarea name="instructions" rows={5} defaultValue={props.instructions.adapted ?? ''} />
        </label>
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
              <label className="stack-tight">
                <span className="visually-hidden">
                  {t('skills.versionsPrompt', { number: question.number })}
                </span>
                <textarea
                  name={`prompt.${question.id}`}
                  rows={4}
                  defaultValue={question.adapted.prompt}
                />
              </label>
              <label className="stack-tight">
                <span className="hint small">
                  {t('skills.versionsQuestionInstructions', { number: question.number })}
                </span>
                <textarea
                  name={`instructions.${question.id}`}
                  rows={2}
                  defaultValue={question.adapted.instructions ?? ''}
                />
              </label>
              {question.adapted.options.map((option, i) => (
                <label key={i} className="stack-tight">
                  <span className="hint small">
                    {t('skills.versionsChoice', { number: question.number, letter: letter(i) })}
                  </span>
                  <input type="text" name={`option.${question.id}`} defaultValue={option} />
                </label>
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
