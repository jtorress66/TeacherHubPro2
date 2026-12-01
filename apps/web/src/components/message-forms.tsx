'use client';

import { useActionState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  replyToFamilyAction,
  sendFamilyMessageAction,
  type MessageFormState,
} from '../app/_lib/message-actions.ts';
import { prefill } from '../server/form-values.ts';
import { Hidden, TextArea } from './form-fields.tsx';
import { FormAlert, Submit } from './forms.tsx';

const initial: MessageFormState = {};

/** The teacher's reply box under a conversation. */
export function ReplyForm({
  locale,
  studentId,
}: {
  readonly locale: Locale;
  readonly studentId: string;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(replyToFamilyAction, initial);
  const sent = prefill(state.values);
  return (
    <form
      action={action}
      className="stack"
      noValidate
      aria-label={t('familyMessages.reply')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale, studentId }} />
      <FormAlert message={state.errors?.form} />
      {state.sent === true ? (
        <p role="status" className="notice">
          {t('familyMessages.sent')}
        </p>
      ) : null}
      <TextArea
        id="reply-body"
        name="body"
        label={t('familyMessages.reply')}
        rows={4}
        defaultValue={sent.text('body')}
        error={state.errors?.body}
      />
      <div>
        <Submit label={t('familyMessages.send')} />
      </div>
    </form>
  );
}

/** The family's message box in their portal. */
export function FamilyMessageForm({
  locale,
  token,
}: {
  readonly locale: Locale;
  readonly token: string;
}) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(sendFamilyMessageAction, initial);
  const sent = prefill(state.values);
  return (
    <form
      action={action}
      className="stack no-print"
      noValidate
      aria-label={t('familyMessages.portalMessage')}
      key={`${String(state.version ?? 0)}-${sent.key}`}
    >
      <Hidden values={{ locale, token }} />
      <FormAlert message={state.errors?.form} />
      {state.sent === true ? (
        <p role="status" className="notice">
          {t('familyMessages.portalSent')}
        </p>
      ) : null}
      <TextArea
        id="family-message-body"
        name="body"
        label={t('familyMessages.portalMessage')}
        rows={4}
        defaultValue={sent.text('body')}
        error={state.errors?.body}
      />
      <div>
        <Submit label={t('familyMessages.portalSend')} />
      </div>
    </form>
  );
}
