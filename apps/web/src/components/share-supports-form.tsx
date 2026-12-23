'use client';

import { useActionState, useState } from 'react';
import type { StudentSupport } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import type { LiveFormState } from '../app/_lib/live-actions.ts';
import { shareSupportsAction } from '../app/_lib/profile-actions.ts';
import { FamilySupportCards } from './family-support-cards.tsx';
import { Hidden } from './form-fields.tsx';
import { FormAlert, Submit } from './forms.tsx';

const initial: LiveFormState = {};

/** The teacher ticks which supports the family sees, with a preview of exactly what they read. */
export function ShareSupportsForm(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly studentId: string;
  readonly supports: readonly StudentSupport[];
  readonly shared: readonly StudentSupport[];
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(shareSupportsAction, initial);
  const [chosen, setChosen] = useState<readonly StudentSupport[]>(props.shared);
  const ids = { locale: props.locale, classId: props.classId, studentId: props.studentId };
  const preview = props.supports.filter((support) => chosen.includes(support));
  return (
    <div className="stack">
      <form action={action} className="stack" aria-label={t('familySupports.shareTitle')}>
        <Hidden values={ids} />
        <FormAlert message={state.errors?.form ?? state.errors?.shared} />
        <fieldset className="toggle-chips">
          <legend>{t('familySupports.shareChoose')}</legend>
          {props.supports.map((support) => (
            <label key={support} className="toggle-chip">
              <input
                type="checkbox"
                name="shared"
                value={support}
                checked={chosen.includes(support)}
                onChange={(event) => {
                  const on = event.target.checked;
                  setChosen((before) =>
                    on ? [...before, support] : before.filter((one) => one !== support),
                  );
                }}
              />
              <span>{t(`skills.support_${support}`)}</span>
            </label>
          ))}
        </fieldset>
        <section className="family-share-preview stack" aria-labelledby="share-preview-heading">
          <h3 id="share-preview-heading">{t('familySupports.sharePreview')}</h3>
          {preview.length === 0 ? (
            <p className="muted">{t('familySupports.sharePreviewNone')}</p>
          ) : (
            <FamilySupportCards locale={props.locale} supports={preview} heading="h4" />
          )}
        </section>
        <Submit label={t('familySupports.shareSave')} />
      </form>
      {props.shared.length === 0 ? null : (
        <form action={action} aria-label={t('familySupports.shareStop')}>
          <Hidden values={ids} />
          <button type="submit" className="button secondary">
            {t('familySupports.shareStop')}
          </button>
        </form>
      )}
    </div>
  );
}
