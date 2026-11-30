import { expect, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';

export const pdfFile = (name = 'form.pdf') => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.7\n% A school form\n', 'utf8'),
});

/** A photo of a signed page, larger than 1 MB as phone photos are. */
export const photoFile = (name = 'signed.jpg') => {
  const buffer = Buffer.alloc(2 * 1024 * 1024, 7);
  buffer.set([0xff, 0xd8, 0xff, 0xe0]);
  return { name, mimeType: 'image/jpeg', buffer };
};

/** Posts a document from the Documents page; `audience` is a class name, or the whole school. */
export async function postDocument(
  page: Page,
  locale: Locale,
  { title, audience, mustReturn }: { title: string; audience?: string; mustReturn: boolean },
): Promise<void> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/documents`);
  const form = page.getByRole('form', { name: t('documents.newDocument') });
  if (audience !== undefined) {
    await form.getByLabel(t('documents.audience')).selectOption({ label: audience });
  }
  await form.getByLabel(t('documents.title')).fill(title);
  await form.getByLabel(t('documents.file')).setInputFiles(pdfFile(`${title}.pdf`));
  if (mustReturn) await form.getByLabel(t('documents.mustReturn')).check();
  await form.getByRole('button', { name: t('documents.post') }).click();
  await expect(form.getByRole('status')).toHaveText(t('documents.posted'));
  await expect(page.getByTestId('document').filter({ hasText: title })).toBeVisible();
}

/** From the family portal: sends a photo back for a document. */
export async function sendBack(page: Page, locale: Locale, title: string): Promise<void> {
  const t = createTranslator(locale);
  const form = page.getByRole('form', { name: t('documents.portalUploadLabel', { title }) });
  await form.getByLabel(t('documents.portalUploadLabel', { title })).setInputFiles(photoFile());
  await form.getByRole('button', { name: t('documents.portalUpload'), exact: true }).click();
  await expect(form.getByRole('status')).toHaveText(t('documents.portalSent'));
}
