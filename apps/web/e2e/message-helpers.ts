import { expect, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';

/** From the family portal: writes to the teacher. */
export async function writeToTeacher(page: Page, locale: Locale, body: string): Promise<void> {
  const t = createTranslator(locale);
  const form = page.getByRole('form', { name: t('familyMessages.portalMessage') });
  await form.getByLabel(t('familyMessages.portalMessage')).fill(body);
  await form.getByRole('button', { name: t('familyMessages.portalSend'), exact: true }).click();
  await expect(form.getByRole('status')).toHaveText(t('familyMessages.portalSent'));
}

/** On an open conversation: the teacher replies. */
export async function replyToFamily(page: Page, locale: Locale, body: string): Promise<void> {
  const t = createTranslator(locale);
  const form = page.getByRole('form', { name: t('familyMessages.reply') });
  await form.getByLabel(t('familyMessages.reply')).fill(body);
  await form.getByRole('button', { name: t('familyMessages.send'), exact: true }).click();
  await expect(form.getByRole('status')).toHaveText(t('familyMessages.sent'));
}
