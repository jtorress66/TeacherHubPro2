'use client';

import { useActionState } from 'react';
import { consentKinds } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  answerConsentAction,
  postConsentAction,
  remindConsentAction,
  type ConsentFormState,
} from '../app/_lib/consent-actions.ts';
import { prefill } from '../server/form-values.ts';
import { ErrorText, Hidden, Select, TextArea, type Option } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';

const initial: ConsentFormState = {};

/** Asks the whole school's families (whoever runs it) or one of the person's classes. */
export function ConsentPostForm({
  locale,
  canPostToSchool,
  classes,
}: {
  readonly locale: Locale;
  readonly canPostToSchool: boolean;
  readonly classes: readonly Option[];
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(postConsentAction, initial);
  const sent = prefill(state.values);
  const errors = state.errors;
  const audiences: Option[] = [
    ...(canPostToSchool ? [{ id: 'school', name: t('consent.wholeSchool') }] : []),
    ...classes,
  ];
  const kinds: Option[] = consentKinds.map((kind) => ({
    id: kind,
    name: t(`consent.kind_${kind}`),
  }));
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('consent.newRequest')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale }} />
      <FormAlert message={errors?.form} />
      {state.saved === true ? (
        <p role="status" className="notice">
          {t('consent.posted')}
        </p>
      ) : null}
      <Select
        id="consent-audience"
        name="audience"
        label={t('consent.audience')}
        options={audiences}
        defaultValue={sent.text('audience', audiences[0]?.id)}
        error={errors?.classId}
      />
      <Select
        id="consent-kind"
        name="kind"
        label={t('consent.kind')}
        options={kinds}
        defaultValue={sent.text('kind', 'permission')}
        error={errors?.kind}
      />
      <Field
        id="consent-title"
        name="title"
        label={t('consent.title')}
        defaultValue={sent.text('title')}
        error={errors?.title}
      />
      <TextArea
        id="consent-details"
        name="details"
        label={t('consent.details')}
        hint={t('consent.detailsHint')}
        rows={5}
        defaultValue={sent.text('details')}
        error={errors?.details}
      />
      <Field
        id="consent-due"
        name="dueDate"
        type="date"
        label={t('consent.dueDate')}
        defaultValue={sent.text('dueDate')}
        error={errors?.dueDate}
      />
      <div>
        <Submit label={t('consent.post')} />
      </div>
    </form>
  );
}

/** Reminds every family still waiting (no student) or one family, with a fresh link by email. */
export function RemindForm({
  locale,
  requestId,
  studentId,
  studentName,
}: {
  readonly locale: Locale;
  readonly requestId: string;
  readonly studentId?: string;
  readonly studentName?: string;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(remindConsentAction, initial);
  const one = studentId !== undefined;
  return (
    <form action={action} className={one ? 'review-form' : 'stack'} noValidate>
      <Hidden values={{ locale, requestId, ...(one ? { studentId } : {}) }} />
      <FormAlert message={state.errors?.form} />
      {state.message === undefined ? null : (
        <p role="status" className="notice">
          {state.message}
        </p>
      )}
      <p className="actions">
        <button
          type="submit"
          className="button secondary"
          aria-label={
            one ? t('consent.remindOneLabel', { name: studentName ?? '' }) : t('consent.remindAll')
          }
        >
          {one ? t('consent.remindOne') : t('consent.remindAll')}
        </button>
      </p>
    </form>
  );
}

/** A family's answer to one request: their typed name, then "I approve" or "I do not approve". */
export function ConsentAnswerForm({
  locale,
  token,
  requestId,
  title,
}: {
  readonly locale: Locale;
  readonly token: string;
  readonly requestId: string;
  readonly title: string;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(answerConsentAction, initial);
  const errors = state.errors;
  const nameId = `signed-${requestId}`;
  return (
    <form
      action={action}
      className="stack no-print"
      noValidate
      aria-label={title}
      key={String(state.version ?? 0)}
    >
      <Hidden values={{ locale, token, requestId }} />
      <FormAlert message={errors?.form ?? errors?.decision} />
      {state.saved === true ? (
        <p role="status" className="notice">
          {t('consent.portalSaved')}
        </p>
      ) : null}
      <div className="field">
        <label htmlFor={nameId}>{t('consent.signedName')}</label>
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
        <button type="submit" name="decision" value="approved" className="button">
          {t('consent.approve')}
        </button>
        <button type="submit" name="decision" value="declined" className="button secondary">
          {t('consent.decline')}
        </button>
      </p>
    </form>
  );
}
