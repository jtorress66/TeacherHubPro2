import { expect, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';

/** A date this many days from today, as a date field takes it (YYYY-MM-DD). */
export const daysFromToday = (days: number): string =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** Posts an announcement from the Announcements page; `audience` is a class name, or the school. */
export async function postAnnouncement(
  page: Page,
  locale: Locale,
  {
    title,
    body,
    audience,
    email = false,
  }: { title: string; body: string; audience?: string; email?: boolean },
): Promise<void> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/announcements`);
  const form = page.getByRole('form', { name: t('schoolNews.newAnnouncement') });
  if (audience !== undefined) {
    await form.getByLabel(t('schoolNews.audience')).selectOption({ label: audience });
  }
  await form.getByLabel(t('schoolNews.title')).fill(title);
  await form.getByLabel(t('schoolNews.message')).fill(body);
  if (email) await form.getByLabel(t('schoolNews.emailFamilies')).check();
  await form.getByRole('button', { name: t('schoolNews.post') }).click();
  await expect(form.getByRole('status')).toHaveText(
    t(email ? 'schoolNews.postedEmailing' : 'schoolNews.posted'),
  );
  await expect(page.getByTestId('announcement').filter({ hasText: title })).toBeVisible();
}

/** Adds a day with no school, or an event, from the School calendar page. */
export async function addSchoolDay(
  page: Page,
  locale: Locale,
  { kind, title, date }: { kind: 'no_school' | 'event'; title: string; date: string },
): Promise<void> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/school-calendar`);
  const form = page.getByRole('form', { name: t('schoolNews.newEvent') });
  await form.getByLabel(t('schoolNews.kind')).selectOption(kind);
  await form.getByLabel(t('schoolNews.eventTitle')).fill(title);
  await form.getByLabel(t('schoolNews.startDate')).fill(date);
  await form.getByRole('button', { name: t('schoolNews.add') }).click();
  await expect(form.getByRole('status')).toHaveText(t('schoolNews.added'));
  await expect(page.getByTestId('school-event').filter({ hasText: title })).toBeVisible();
}
