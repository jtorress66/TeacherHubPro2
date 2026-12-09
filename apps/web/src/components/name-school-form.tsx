'use client';

import { useActionState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import type { FormState } from '../app/_lib/actions.ts';
import { nameSchoolAction } from '../app/_lib/name-school-actions.ts';
import { prefill } from '../server/form-values.ts';
import { Hidden } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';

const initial: FormState = {};

/**
 * The school's name; the town appears once another school turns out to have the same name, and
 * is added to it: "Colegio San José (Ponce)".
 */
export function NameSchoolForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(nameSchoolAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  const askTown = errors?.town !== undefined || (sent.text('town') ?? '') !== '';
  return (
    <form action={action} className="stack" noValidate aria-label={t('nameSchool.title')}>
      <Hidden values={{ locale }} />
      <FormAlert message={errors?.form} />
      <Field
        label={t('nameSchool.name')}
        name="name"
        autoComplete="organization"
        hint={t('nameSchool.nameHint')}
        defaultValue={sent.text('name')}
        error={errors?.name}
        required
      />
      {askTown ? (
        <Field
          label={t('nameSchool.town')}
          name="town"
          autoComplete="address-level2"
          hint={t('nameSchool.townHint')}
          defaultValue={sent.text('town')}
          error={errors?.town}
          required
        />
      ) : null}
      <Submit label={t('nameSchool.save')} />
    </form>
  );
}
