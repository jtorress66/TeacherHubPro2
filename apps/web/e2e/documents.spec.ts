import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { joinSchoolOf } from './database.ts';
import { postDocument, sendBack } from './document-helpers.ts';
import {
  classWithStudents,
  continueHere,
  logIn,
  signUp,
  skipTour,
  uniqueEmail,
} from './helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`families download forms and send them back; the school reviews them (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    const id = randomUUID().slice(0, 6);
    const packet = `Enrollment packet ${id}`;
    const slip = `Trip slip ${id}`;

    // Whoever runs the school asks every family for the enrollment packet.
    const ownerEmail = await signUp(page, locale);
    await page.getByRole('link', { name: t('documents.navLink'), exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('documents.pageTitle'));
    await postDocument(page, locale, { title: packet, mustReturn: true });

    // A colleague teaches Historia 6 and asks its families for a signed trip slip.
    const colleague = await browser.newContext();
    const teacherPage = await colleague.newPage();
    const teacherEmail = await signUp(teacherPage, locale, uniqueEmail('colleague'));
    await joinSchoolOf(teacherEmail, ownerEmail);
    await colleague.clearCookies();
    await skipTour(teacherPage);
    await logIn(teacherPage, locale, teacherEmail);
    await continueHere(teacherPage, locale);
    await expect(teacherPage).toHaveURL(new RegExp(`/${locale}/app`));
    const classPath = await classWithStudents(teacherPage, locale);
    await postDocument(teacherPage, locale, {
      title: slip,
      audience: 'Historia 6',
      mustReturn: true,
    });

    // The teacher cannot check the school's enrollment returns, only their own slip's.
    await teacherPage.goto(`/${locale}/app/documents`);
    await expect(
      teacherPage.getByRole('link', { name: t('documents.checkReturnsLabel', { title: packet }) }),
    ).toHaveCount(0);
    await expect(
      teacherPage.getByRole('link', { name: t('documents.checkReturnsLabel', { title: slip }) }),
    ).toBeVisible();

    // Ben's family opens their portal, downloads the slip, and sends both back from a phone.
    await teacherPage.goto(`${classPath}/portal-links`);
    await teacherPage
      .getByRole('button', { name: t('portalLinks.showLink') })
      .first()
      .click();
    const url = (await teacherPage.getByTestId('portal-link').first().getAttribute('href')) ?? '';
    const parent = await (await browser.newContext()).newPage();
    await parent.goto(url);
    const documents = parent.getByRole('region', { name: t('documents.portalHeading') });
    await expect(documents.getByTestId('family-document')).toHaveCount(2);
    const download = documents.getByRole('link', {
      name: t('documents.portalDownloadLabel', { title: slip }),
    });
    const file = await parent.request.get((await download.getAttribute('href')) ?? '');
    expect(file.status()).toBe(200);
    expect(file.headers()['content-disposition']).toMatch(/^attachment;/u);
    await sendBack(parent, locale, slip);
    await sendBack(parent, locale, packet);

    // The teacher approves the slip; opening the photo is a download.
    await teacherPage.goto(`/${locale}/app/documents`);
    await teacherPage
      .getByRole('link', { name: t('documents.checkReturnsLabel', { title: slip }) })
      .click();
    const row = teacherPage.getByTestId('return-row').filter({ hasText: 'Ben Acosta' });
    await expect(row).toContainText(t('documents.status_received'));
    const photo = await teacherPage.request.get(
      (await row
        .getByRole('link', { name: t('documents.openFileLabel', { name: 'Ben Acosta' }) })
        .getAttribute('href')) ?? '',
    );
    expect(photo.headers()['content-type']).toBe('image/jpeg');
    expect((await photo.body()).length).toBe(2 * 1024 * 1024);
    await row.getByRole('button', { name: t('documents.approve') }).click();
    await expect(row.getByRole('status')).toHaveText(t('documents.reviewed'));
    await colleague.close();

    // The school asks for a change on the packet, and the dashboard counted it first.
    await page.goto(`/${locale}/app`);
    await expect(page.getByTestId('returns-to-review')).toHaveText(
      new RegExp(
        t('documents.toReview', { count: 1 }).replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'),
        'u',
      ),
    );
    await page.goto(`/${locale}/app/documents`);
    await page
      .getByRole('link', { name: t('documents.checkReturnsLabel', { title: packet }) })
      .click();
    const packetRow = page.getByTestId('return-row').filter({ hasText: 'Ben Acosta' });
    await packetRow.getByLabel(t('documents.note')).fill('Please sign page 2');
    await packetRow.getByRole('button', { name: t('documents.askChanges') }).click();
    await expect(packetRow.getByRole('status')).toHaveText(t('documents.reviewed'));

    // The family sees both answers.
    await parent.reload();
    const statuses = parent.getByTestId('family-document-status');
    await expect(statuses.filter({ hasText: t('documents.status_approved') })).toHaveCount(1);
    await expect(
      statuses.filter({ hasText: t('documents.portalNote', { note: 'Please sign page 2' }) }),
    ).toHaveCount(1);
    await parent.context().close();
  });
}
