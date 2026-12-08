'use client';

import { useActionState, useState } from 'react';
import { aiUseRules, consentKinds, type ConsentRules } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  answerConsentAction,
  postConsentAction,
  remindConsentAction,
  setConsentRulesAction,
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
  template,
}: {
  readonly locale: Locale;
  readonly canPostToSchool: boolean;
  readonly classes: readonly Option[];
  /** Ready-made wording to start from, until the first request is sent. */
  readonly template?: { readonly kind: string; readonly title: string; readonly details: string };
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(postConsentAction, initial);
  const sent = prefill(state.values);
  const start = state.version === undefined && state.values === undefined ? template : undefined;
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
        defaultValue={sent.text('kind', start?.kind ?? 'permission')}
        error={errors?.kind}
      />
      <Field
        id="consent-title"
        name="title"
        label={t('consent.title')}
        defaultValue={sent.text('title', start?.title)}
        error={errors?.title}
      />
      <TextArea
        id="consent-details"
        name="details"
        label={t('consent.details')}
        hint={t('consent.detailsHint')}
        rows={5}
        defaultValue={sent.text('details', start?.details)}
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

/**
 * A family's answer to one request: their typed name, then "I approve" or "I do not approve".
 * Once answered, the form stays closed behind "Change my answer" until they open it again.
 */
export function ConsentAnswerForm({
  locale,
  token,
  requestId,
  title,
  answered,
}: {
  readonly locale: Locale;
  readonly token: string;
  readonly requestId: string;
  readonly title: string;
  readonly answered: boolean;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(answerConsentAction, initial);
  const version = state.version ?? 0;
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const errors = state.errors;
  const nameId = `signed-${requestId}`;
  const showForm = !answered || openedAt === version || errors !== undefined;
  return (
    <div className="stack no-print">
      {state.saved === true ? (
        <p role="status" className="notice">
          {t('consent.portalSaved')}
        </p>
      ) : null}
      {showForm ? (
        <form action={action} className="stack" noValidate aria-label={title} key={version}>
          <Hidden values={{ locale, token, requestId }} />
          <FormAlert message={errors?.form ?? errors?.decision} />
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
      ) : (
        <p className="actions">
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              setOpenedAt(version);
            }}
          >
            {t('consent.changeAnswer')}
          </button>
        </p>
      )}
    </div>
  );
}

/** What families must agree to first, for whoever runs the school. */
export function ConsentRulesForm({
  locale,
  rules,
}: {
  readonly locale: Locale;
  readonly rules: ConsentRules;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(setConsentRulesAction, initial);
  const options: Option[] = aiUseRules.map((rule) => ({
    id: rule,
    name: t(`consent.rulesAi_${rule}`),
  }));
  return (
    <form action={action} className="stack" noValidate aria-label={t('consent.rulesHeading')}>
      <Hidden values={{ locale }} />
      <FormAlert message={state.errors?.form ?? state.errors?.aiUse} />
      <div className="field">
        <label className="checkbox">
          <input type="checkbox" name="studentLinks" defaultChecked={rules.studentLinks} />{' '}
          {t('consent.rulesLinks')}
        </label>
        <p className="hint">{t('consent.rulesLinksHint')}</p>
      </div>
      <Select
        id="consent-ai-use"
        name="aiUse"
        label={t('consent.rulesAi')}
        options={options}
        defaultValue={rules.aiUse}
      />
      <p className="hint">{t('consent.rulesAiHint')}</p>
      {state.saved === true ? (
        <p role="status" className="notice">
          {t('consent.rulesSaved')}
        </p>
      ) : null}
      <div>
        <Submit label={t('consent.rulesSave')} />
      </div>
    </form>
  );
}
