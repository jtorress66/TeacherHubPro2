'use client';

import { useActionState } from 'react';
import { maxInterests, onStudentPages, supportsByArea, type StudentSupport } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import type { LiveFormState } from '../app/_lib/live-actions.ts';
import { setSupportsAction } from '../app/_lib/profile-actions.ts';
import { prefill } from '../server/form-values.ts';
import { Hidden } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';

const initial: LiveFormState = {};

/** What helps the student learn, grouped by area with what each does, and up to five interests. */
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
      <p className="hint">{t('skills.supportsNeedsHint')}</p>
      <div className="support-areas">
        {supportsByArea().map(({ area, supports }) => (
          <fieldset key={area} className="support-area stack">
            <legend>{t(`skills.supportArea_${area}`)}</legend>
            {supports.map((support) => (
              <label key={support} className="support-option">
                <input
                  type="checkbox"
                  name="supports"
                  value={support}
                  defaultChecked={chosen.includes(support)}
                  aria-labelledby={`support-name-${support}`}
                  aria-describedby={`support-hint-${support}`}
                />
                <span className="stack-tight">
                  <span className="support-name">
                    <span id={`support-name-${support}`}>{t(`skills.support_${support}`)}</span>
                    {onStudentPages(support) ? (
                      <span className="chip support-page-chip">{t('skills.supportOnPages')}</span>
                    ) : null}
                  </span>
                  <span className="hint small" id={`support-hint-${support}`}>
                    {t(`skills.supportHint_${support}`)}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      {errors?.supports ? <p className="field-error">{errors.supports}</p> : null}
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
