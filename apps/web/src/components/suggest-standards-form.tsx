'use client';

import { useActionState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import { suggestStandardsAction } from '../app/_lib/assignment-standards-actions.ts';
import type { LiveFormState } from '../app/_lib/live-actions.ts';
import { FormAlert, Submit } from './forms.tsx';
import { Hidden } from './form-fields.tsx';

const initial: LiveFormState = {};

/** TeacherHubPro 2.0: asks the AI which of the assignment's standards each question tests. */
export function SuggestStandardsForm(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly assignmentId: string;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(suggestStandardsAction, initial);
  return (
    <form action={action} className="stack" noValidate aria-label={t('standards.suggestButton')}>
      <Hidden
        values={{ locale: props.locale, classId: props.classId, assignmentId: props.assignmentId }}
      />
      <p className="hint">{t('standards.suggestHint')}</p>
      <FormAlert message={state.errors?.form} />
      <Submit label={t('standards.suggestButton')} />
    </form>
  );
}
