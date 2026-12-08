import { expect, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';

/** Asks families from the Family consent page; `audience` is a class name, or the whole school. */
export async function askFamilies(
  page: Page,
  locale: Locale,
  {
    title,
    details,
    audience,
    kind = 'permission',
    dueDate,
  }: {
    title: string;
    details: string;
    audience?: string;
    kind?: 'permission' | 'data_consent' | 'ai_use' | 'other';
    dueDate?: string;
  },
): Promise<void> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/consent`);
  const form = page.getByRole('form', { name: t('consent.newRequest') });
  if (audience !== undefined) {
    await form.getByLabel(t('consent.audience')).selectOption({ label: audience });
  }
  await form.getByLabel(t('consent.kind')).selectOption(kind);
  await form.getByLabel(t('consent.title')).fill(title);
  await form.getByLabel(t('consent.details')).fill(details);
  if (dueDate !== undefined) await form.getByLabel(t('consent.dueDate')).fill(dueDate);
  await form.getByRole('button', { name: t('consent.post') }).click();
  await expect(form.getByRole('status')).toHaveText(t('consent.posted'));
  await expect(page.getByTestId('consent-request').filter({ hasText: title })).toBeVisible();
}

/** From the family portal: signs with a typed name and approves or declines a request. */
export async function answerRequest(
  page: Page,
  locale: Locale,
  { title, name, approve }: { title: string; name: string; approve: boolean },
): Promise<void> {
  const t = createTranslator(locale);
  const form = page.getByRole('form', { name: title });
  await form.getByLabel(t('consent.signedName')).fill(name);
  await form
    .getByRole('button', {
      name: t(approve ? 'consent.approve' : 'consent.decline'),
      exact: true,
    })
    .click();
  await expect(form.getByRole('status')).toHaveText(t('consent.portalSaved'));
}
