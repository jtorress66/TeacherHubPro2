'use client';

import { useActionState } from 'react';
import { maxInterests, studentSupports, type StudentSupport } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import type { LiveFormState } from '../app/_lib/live-actions.ts';
import { setSupportsAction } from '../app/_lib/profile-actions.ts';
import { prefill } from '../server/form-values.ts';
import { Hidden } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';

const initial: LiveFormState = {};

/** What helps the student learn, as toggle chips, and up to five interests. */
export function SupportsForm(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly studentId: string;
  readonly supports: readonly StudentSupport[];
  readonly interests: readonly string[];
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(setSupportsAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  const chosen = sent.all('supports', [...props.supports]);
  const interests = sent.all('interest', [...props.interests]);
  return (
    <form
      key={sent.key}
      action={action}
      className="stack"
      noValidate
      aria-label={t('skills.supportsTitle')}
    >
      <Hidden
        values={{ locale: props.locale, classId: props.classId, studentId: props.studentId }}
      />
      <FormAlert message={errors?.form} />
      <fieldset className="toggle-chips">
        <legend className="visually-hidden">{t('skills.supportsTitle')}</legend>
        {studentSupports.map((support) => (
          <label key={support} className="toggle-chip">
            <input
              type="checkbox"
              name="supports"
              value={support}
              defaultChecked={chosen.includes(support)}
            />
            <span>{t(`skills.support_${support}`)}</span>
          </label>
        ))}
        {errors?.supports ? <p className="field-error">{errors.supports}</p> : null}
      </fieldset>
      <fieldset className="stack">
        <legend>{t('skills.interestsTitle')}</legend>
        <p className="hint">{t('skills.interestsHint')}</p>
        <div className="interest-fields">
          {Array.from({ length: maxInterests }, (_, index) => (
            <Field
              key={index}
              id={`interest-${String(index + 1)}`}
              name="interest"
              label={t('skills.interestLabel', { number: index + 1 })}
              defaultValue={interests[index] ?? ''}
            />
          ))}
        </div>
        {errors?.interests ? <p className="field-error">{errors.interests}</p> : null}
      </fieldset>
      <Submit label={t('skills.supportsSave')} />
    </form>
  );
}
