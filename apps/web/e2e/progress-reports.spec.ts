import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a teacher sends progress reports, a family signs, and the teacher sees who signed (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    const title = `First quarter ${randomUUID().slice(0, 6)}`;
    await signUp(page, locale);
    const classPath = await classWithStudents(page, locale);

    // The teacher sends every family a copy of the report card.
    await page.goto(`${classPath}/report-cards`);
    const send = page.getByRole('form', { name: t('progress.heading') });
    await send.getByRole('button', { name: t('progress.send') }).click();
    await expect(send.getByLabel(t('progress.title'))).toHaveAttribute('aria-invalid', 'true');
    await send.getByLabel(t('progress.title')).fill(title);
    await send.getByRole('button', { name: t('progress.send') }).click();
    await expect(page.getByRole('status')).toHaveText(t('progress.sent', { count: 3 }));
    const batch = page.getByTestId('progress-batch').filter({ hasText: title });
    await expect(batch).toContainText(t('progress.counts', { signed: 0, waiting: 3 }));

    // Ben's family reads it in their portal and signs with their typed name.
    await page.goto(`${classPath}/portal-links`);
    await page
      .getByRole('button', { name: t('portalLinks.showLink') })
      .first()
      .click();
    const url = (await page.getByTestId('portal-link').first().getAttribute('href')) ?? '';
    const family = await (await browser.newContext()).newPage();
    await family.goto(url);
    const reports = family.getByRole('region', { name: t('progress.portalHeading') });
    await expect(reports.getByTestId('family-progress')).toHaveCount(1);
    await expect(reports).toContainText(title);
    await expect(reports).toContainText(t('progress.noGrades'));
    const sign = reports.getByRole('form', { name: t('progress.signLabel', { title }) });
    await sign.getByLabel(t('progress.signedName')).fill('María Acosta');
    await sign.getByRole('button', { name: t('progress.sign') }).click();
    await expect(reports.getByTestId('family-progress-signed')).toContainText('María Acosta');
    await expect(sign).toHaveCount(0);
    expect(await axe(family)).toEqual([]);

    // The teacher sees who signed, and can remind the others and download the record.
    await page.goto(`${classPath}/report-cards`);
    await page.getByRole('link', { name: t('progress.openLabel', { title }) }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    const ben = page.getByRole('row').filter({ hasText: 'Acosta, Ben' });
    await expect(ben).toContainText(t('progress.status_signed'));
    await expect(ben).toContainText('María Acosta');
    await page.getByRole('button', { name: t('progress.remind') }).click();
    await expect(page.getByRole('status')).toHaveText(
      t('progress.reminded', { sent: 0, noEmail: 2 }),
    );
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: t('progress.download') }).click();
    expect((await download).suggestedFilename()).toContain(title);
    expect(await axe(page)).toEqual([]);
  });
}
