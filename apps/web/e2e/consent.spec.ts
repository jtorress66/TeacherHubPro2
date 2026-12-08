import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { answerRequest, askFamilies } from './consent-helpers.ts';
import { classWithStudents, signUp } from './helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`families approve a request in their portal; the school sees, reminds and keeps the record (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    const title = `Photo release ${randomUUID().slice(0, 6)}`;

    // Whoever runs the school asks every family about photos on the school website.
    await signUp(page, locale);
    const classPath = await classWithStudents(page, locale);
    await page.getByRole('link', { name: t('consent.navLink'), exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('consent.pageTitle'));
    await askFamilies(page, locale, {
      title,
      details: 'May we put class photos on the school website?',
      kind: 'data_consent',
      dueDate: '2030-05-20',
    });
    const listed = page.getByTestId('consent-request').filter({ hasText: title });
    await expect(listed.getByTestId('consent-counts')).toHaveText(
      t('consent.counts', { approved: 0, declined: 0, waiting: 3 }),
    );

    // Ben's family opens their portal: the request is near the top, and a name is needed to sign.
    await page.goto(`${classPath}/portal-links`);
    await page
      .getByRole('button', { name: t('portalLinks.showLink') })
      .first()
      .click();
    const url = (await page.getByTestId('portal-link').first().getAttribute('href')) ?? '';
    const parent = await (await browser.newContext()).newPage();
    await parent.goto(url);
    const consents = parent.getByRole('region', { name: t('consent.portalHeading') });
    await expect(consents.getByTestId('family-consent')).toHaveCount(1);
    await expect(consents).toContainText('May we put class photos on the school website?');
    const form = consents.getByRole('form', { name: title });
    await form.getByRole('button', { name: t('consent.approve'), exact: true }).click();
    await expect(form.getByLabel(t('consent.signedName'))).toHaveAttribute('aria-invalid', 'true');
    await answerRequest(parent, locale, { title, name: 'María Acosta', approve: true });
    await expect(consents.getByTestId('family-consent-answer')).toContainText('María Acosta');

    // The school sees the answer and the signature, and reminds the families still waiting.
    await page.goto(`/${locale}/app/consent`);
    await page.getByRole('link', { name: t('consent.openLabel', { title }) }).click();
    await expect(page.getByTestId('consent-counts')).toHaveText(
      t('consent.counts', { approved: 1, declined: 0, waiting: 2 }),
    );
    const ben = page.getByTestId('consent-row').filter({ hasText: 'Ben Acosta' });
    await expect(ben).toContainText(t('consent.status_approved'));
    await expect(ben).toContainText('María Acosta');
    await page.getByRole('button', { name: t('consent.remindAll') }).click();
    // The made-up families have no email address, so the page says how to reach them instead.
    await expect(page.getByRole('status')).toHaveText(
      t('consent.remindedNoEmail', { sent: 0, noEmail: 2 }),
    );

    // The family changes its mind; every answer stays in the record and the CSV.
    await parent.reload();
    await answerRequest(parent, locale, { title, name: 'María Acosta', approve: false });
    await page.reload();
    await expect(ben).toContainText(t('consent.status_declined'));
    const history = page.getByRole('list', { name: t('consent.historyHeading') });
    await expect(history.getByRole('listitem')).toHaveCount(2);
    const csv = await page.request.get(
      (await page.getByTestId('consent-download').getAttribute('href')) ?? '',
    );
    expect(csv.status()).toBe(200);
    expect(csv.headers()['content-type']).toContain('text/csv');
    const text = await csv.text();
    expect(text).toContain(
      `${title},Ben Acosta,Historia 6,${t('consent.status_approved')},María Acosta`,
    );
    expect(text).toContain(
      `${title},Ben Acosta,Historia 6,${t('consent.status_declined')},María Acosta`,
    );
    expect(text).toContain(`${title},Ana Zayas,Historia 6,${t('consent.status_waiting')}`);
  });
}
