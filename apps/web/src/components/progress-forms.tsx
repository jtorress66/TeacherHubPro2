'use client';

import { useActionState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  remindProgressAction,
  sendProgressAction,
  signProgressAction,
  type ProgressFormState,
} from '../app/_lib/progress-actions.ts';
import { ErrorText, Hidden } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';

const initial: ProgressFormState = {};

function Status({ message }: { readonly message: string | undefined }) {
  return message === undefined ? null : (
    <p role="status" className="notice">
      {message}
    </p>
  );
}

/** Sends every student's family a copy of their report card, under a title the teacher gives. */
export function ProgressSendForm({
  locale,
  classId,
}: {
  readonly locale: Locale;
  readonly classId: string;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(sendProgressAction, initial);
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('progress.heading')}
      key={state.version ?? 0}
    >
      <Hidden values={{ locale, classId }} />
      <FormAlert message={state.errors?.form} />
      <Status message={state.message} />
      <Field
        label={t('progress.title')}
        name="title"
        id="progress-title"
        hint={t('progress.titleHint')}
        error={state.errors?.title}
      />
      <div>
        <Submit label={t('progress.send')} />
      </div>
    </form>
  );
}

/** Emails a fresh portal link to every family that has not signed this sending yet. */
export function ProgressRemindForm({
  locale,
  classId,
  batchId,
}: {
  readonly locale: Locale;
  readonly classId: string;
  readonly batchId: string;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(remindProgressAction, initial);
  return (
    <form action={action} className="stack" noValidate aria-label={t('progress.remind')}>
      <Hidden values={{ locale, classId, batchId }} />
      <FormAlert message={state.errors?.form} />
      <Status message={state.message} />
      <p className="hint">{t('progress.remindHint')}</p>
      <p className="actions">
        <button type="submit" className="button secondary">
          {t('progress.remind')}
        </button>
      </p>
    </form>
  );
}

/** A family types their name and signs that they read a progress report. */
export function ProgressSignForm({
  locale,
  token,
  reportId,
  title,
}: {
  readonly locale: Locale;
  readonly token: string;
  readonly reportId: string;
  readonly title: string;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(signProgressAction, initial);
  const errors = state.errors;
  const nameId = `progress-signed-${reportId}`;
  if (state.saved === true) {
    return (
      <p role="status" className="notice">
        {t('progress.saved')}
      </p>
    );
  }
  return (
    <form
      action={action}
      className="stack no-print"
      noValidate
      aria-label={t('progress.signLabel', { title })}
    >
      <Hidden values={{ locale, token, reportId }} />
      <FormAlert message={errors?.form} />
      <div className="field">
        <label htmlFor={nameId}>{t('progress.signedName')}</label>
        <input
          id={nameId}
          name="signedName"
          autoComplete="name"
          aria-invalid={errors?.signedName ? true : undefined}
          aria-describedby={errors?.signedName ? `${nameId}-error` : undefined}
        />
        <ErrorText id={nameId} message={errors?.signedName} />
      </div>
      <p className="actions">
        <button type="submit" className="button">
          {t('progress.sign')}
        </button>
      </p>
    </form>
  );
}
