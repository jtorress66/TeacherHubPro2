'use client';

import { useActionState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  setSpokenAnswersAction,
  type SchoolFeaturesState,
} from '../app/_lib/school-overview-actions.ts';
import { FormAlert, Submit } from './forms.tsx';

const initial: SchoolFeaturesState = {};

/**
 * Whether students whose teacher chose spoken answers may speak instead of type: off until whoever
 * runs the school turns it on, with where the voice goes said plainly.
 */
export function SpokenAnswersForm(props: { readonly locale: Locale; readonly on: boolean }) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(setSpokenAnswersAction, initial);
  return (
    <form action={action} className="stack" noValidate aria-label={t('skills.schoolSupportsTitle')}>
      <input type="hidden" name="locale" value={props.locale} />
      <FormAlert message={state.errors?.form} />
      <div className="field">
        <label className="checkbox">
          <input
            type="checkbox"
            name="spokenAnswers"
            defaultChecked={props.on}
            aria-describedby="spoken-answers-hint"
          />{' '}
          {t('skills.spokenSwitch')}
        </label>
        <p className="hint" id="spoken-answers-hint">
          {t('skills.spokenHint')}
        </p>
      </div>
      {state.saved ? (
        <p role="status" className="notice">
          {t('schoolOverview.saved')}
        </p>
      ) : null}
      <div>
        <Submit label={t('schoolOverview.save')} />
      </div>
    </form>
  );
}
