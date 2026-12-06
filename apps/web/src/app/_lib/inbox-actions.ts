'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { languages, type InboxMessageId, type Language } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { requireUser } from './auth.ts';

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const textOf = (data: FormData, name: string): string => {
  const value = data.get(name);
  return typeof value === 'string' ? value : '';
};

const page = (locale: Locale) => `/${locale}/app/super-admin/inbox`;

/** "Send reply": the reply as edited, signed in the chosen language. */
export async function sendInboxReplyAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const chosen = textOf(data, 'language');
  const language: Language = (languages as readonly string[]).includes(chosen)
    ? (chosen as Language)
    : 'en';
  const sent = await getAppContainer().sendInboxReply.execute({
    actor: user,
    messageId: textOf(data, 'messageId') as InboxMessageId,
    language,
    subject: textOf(data, 'subject'),
    body: textOf(data, 'body'),
  });
  revalidatePath(page(locale));
  const notice = sent.ok
    ? 'sent'
    : 'field' in sent.error && sent.error.field === 'body'
      ? 'emptyBody'
      : 'failed';
  redirect(`${page(locale)}?notice=${notice}`);
}

/** "Dismiss": closes the email without a reply. */
export async function dismissInboxMessageAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  await getAppContainer().dismissInboxMessage.execute({
    actor: user,
    messageId: textOf(data, 'messageId') as InboxMessageId,
  });
  revalidatePath(page(locale));
}
