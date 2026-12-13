'use client';

import { useActionState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import { requestMisconceptionsAction } from '../../app/_lib/lesson-actions.ts';
import type { LiveFormState } from '../../app/_lib/live-actions.ts';
import { FormAlert, Submit } from '../forms.tsx';
import { Hidden } from '../form-fields.tsx';

const initial: LiveFormState = {};

/** Asks the AI to draft what the class misunderstood in this finished lesson. */
export function MisconceptionsForm(props: {
  readonly locale: Locale;
  readonly sessionId: string;
  readonly label: string;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(requestMisconceptionsAction, initial);
  const errors = state.errors;
  return (
    <form action={action} className="stack" noValidate aria-label={t('lessons.summaryTitle')}>
      <Hidden values={{ locale: props.locale, sessionId: props.sessionId }} />
      <FormAlert message={errors?.form ?? errors?.status} />
      <Submit label={props.label} />
    </form>
  );
}
