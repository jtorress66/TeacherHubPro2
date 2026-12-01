'use server';

import { revalidatePath } from 'next/cache';
import type { StudentId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { submittedValues, type SubmittedValues } from '../../server/form-values.ts';
import { requireUser } from './auth.ts';

export interface MessageFormState {
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  readonly sent?: boolean;
  /** Changes after each message, so the box starts empty again. */
  readonly version?: number;
}

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

/** The class's teacher answers a family. */
export async function replyToFamilyAction(
  state: MessageFormState,
  data: FormData,
): Promise<MessageFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const studentId = text(data, 'studentId') as StudentId;
  const sent = await getAppContainer().replyToFamily.execute({
    actor: user,
    studentId,
    body: text(data, 'body'),
  });
  if (!sent.ok) return rejectedForm(sent.error, locale, data);
  revalidatePath(`/${locale}/app/messages/${studentId}`);
  return { sent: true, version: (state.version ?? 0) + 1 };
}

/** A family writes to the teacher from their portal. */
export async function sendFamilyMessageAction(
  state: MessageFormState,
  data: FormData,
): Promise<MessageFormState> {
  const locale = localeOf(data);
  const t = createTranslator(locale);
  const token = text(data, 'token');
  const sent = await getAppContainer().sendFamilyMessage.execute({
    token,
    body: text(data, 'body'),
  });
  if (!sent.ok) {
    const { error } = sent;
    if ('code' in error && error.code === 'rate_limited') {
      return { errors: { body: t('familyMessages.portalTooMany') }, values: submittedValues(data) };
    }
    return rejectedForm(error, locale, data);
  }
  revalidatePath(`/${locale}/p/${token}`);
  return { sent: true, version: (state.version ?? 0) + 1 };
}
