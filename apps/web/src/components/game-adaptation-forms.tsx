'use client';

import { useActionState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  approveGameAdaptationAction,
  requestGameAdaptationAction,
} from '../app/_lib/game-version-actions.ts';
import type { LiveFormState } from '../app/_lib/live-actions.ts';
import { FormAlert, Submit } from './forms.tsx';
import { Hidden } from './form-fields.tsx';
import { SupportAreasSwitch } from './support-areas-switch.tsx';

const initial: LiveFormState = {};

/** Learning differences: asks the AI for a version of the game written for areas of need. */
export function RequestGameAdaptationForm(props: {
  readonly locale: Locale;
  readonly gameId: string;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(requestGameAdaptationAction, initial);
  return (
    <form action={action} className="stack" noValidate aria-label={t('skills.versionsCreate')}>
      <Hidden values={{ locale: props.locale, gameId: props.gameId }} />
      <FormAlert message={state.errors?.form} />
      <SupportAreasSwitch locale={props.locale} chosen={[]} />
      <Submit label={t('skills.versionsCreate')} />
    </form>
  );
}

/** One game item's wording: the original beside the adapted text the teacher may edit. */
export interface GameItemPair {
  readonly index: number;
  readonly original: { readonly text: string; readonly options: readonly string[] };
  readonly adapted: { readonly text: string; readonly options: readonly string[] };
}

const letter = (index: number) => String.fromCharCode(65 + index);

/**
 * The AI's draft of a game beside the original, every adapted line editable, and the students who
 * play it (ticked from their supports). Nothing is saved before the teacher approves.
 */
export function ApproveGameAdaptationForm(props: {
  readonly locale: Locale;
  readonly gameId: string;
  readonly jobId: string;
  readonly items: readonly GameItemPair[];
  /** Fill-in sentences: each must keep its one blank. */
  readonly sentences: boolean;
  readonly students: readonly {
    readonly id: string;
    readonly name: string;
    readonly suggested: boolean;
  }[];
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(approveGameAdaptationAction, initial);
  return (
    <form action={action} className="stack" noValidate aria-label={t('skills.versionsReview')}>
      <Hidden values={{ locale: props.locale, gameId: props.gameId, jobId: props.jobId }} />
      <FormAlert message={state.errors?.form} />
      {props.sentences ? <p className="hint">{t('skills.gameVersionsBlankHint')}</p> : null}
      {props.items.map((item) => {
        const number = item.index + 1;
        return (
          <fieldset key={item.index} className="version-question stack">
            <legend>{t('skills.gameVersionsItem', { number })}</legend>
            <input type="hidden" name="item" value={item.index} />
            <div className="version-pair">
              <div className="version-original stack-tight">
                <span className="version-label">{t('skills.versionsOriginal')}</span>
                <p className="pre-line">{item.original.text}</p>
                {item.original.options.length === 0 ? null : (
                  <ol className="version-options" type="A">
                    {item.original.options.map((option, i) => (
                      <li key={i}>{option}</li>
                    ))}
                  </ol>
                )}
              </div>
              <div className="version-adapted stack-tight">
                <span className="version-label">{t('skills.versionsAdapted')}</span>
                <label className="stack-tight">
                  <span className="visually-hidden">
                    {t('skills.gameVersionsItem', { number })}
                  </span>
                  <textarea
                    name={`text.${String(item.index)}`}
                    rows={3}
                    maxLength={300}
                    defaultValue={item.adapted.text}
                  />
                </label>
                {item.adapted.options.map((option, i) => (
                  <label key={i} className="stack-tight">
                    <span className="hint small">
                      {t('skills.gameVersionsChoice', { number, letter: letter(i) })}
                    </span>
                    <input
                      type="text"
                      name={`option.${String(item.index)}`}
                      maxLength={300}
                      defaultValue={option}
                    />
                  </label>
                ))}
              </div>
            </div>
          </fieldset>
        );
      })}
      <fieldset className="stack" aria-describedby="versions-who-hint">
        <legend>{t('skills.versionsWho')}</legend>
        <p id="versions-who-hint" className="hint">
          {t('skills.gameVersionsWhoHint')}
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
