import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp } from './helpers.ts';
import { replyToFamily, writeToTeacher } from './message-helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a family writes, the teacher replies, and neither email carries the message (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(150_000);
    const id = randomUUID().slice(0, 6);
    const question = `Will there be homework over the break? ${id}`;
    const answer = `Only reading, 20 minutes a day. ${id}`;
    const teacherEmail = await signUp(page, locale);
    const classPath = await classWithStudents(page, locale);

    // Ben's family opens their portal and writes to the teacher.
    await page.goto(`${classPath}/portal-links`);
    await page
      .getByRole('button', { name: t('portalLinks.showLink') })
      .first()
      .click();
    const url = (await page.getByTestId('portal-link').first().getAttribute('href')) ?? '';
    const parent = await (await browser.newContext()).newPage();
    await parent.goto(url);
    const portal = parent.getByRole('region', { name: t('familyMessages.portalHeading') });
    await expect(portal).toContainText(t('familyMessages.oversight'));
    await expect(portal).toContainText(t('familyMessages.portalNone'));
    await writeToTeacher(parent, locale, question);
    await expect(portal.getByTestId('message')).toHaveCount(1);

    // The teacher's menu counts it; the email says only that a family wrote.
    await page.goto(`/${locale}/app`);
    // The closed group says something waits inside; opened, the page itself does.
    const group = page
      .getByRole('navigation', { name: t('app.name') })
      .locator('details')
      .filter({ has: page.getByText(t('nav.groupFamilies'), { exact: true }) });
    await expect(group.locator('summary')).toContainText('1');
    await group.locator('summary').click();
    await expect(
      group.getByRole('link', { name: new RegExp(t('familyMessages.navLink'), 'u') }),
    ).toContainText('1');
    await page.goto(`/${locale}/dev/mail`);
    const notice = page
      .getByRole('article')
      .filter({ hasText: `To ${teacherEmail}` })
      .first();
    await expect(notice).toContainText(
      t('familyMessages.emailTeacherSubject', { className: 'Historia 6' }),
    );
    await expect(notice).not.toContainText(question);

    // The teacher opens the conversation, sees the message as new, and replies.
    await page.goto(`/${locale}/app/messages`);
    const conversation = page.getByTestId('conversation').filter({ hasText: 'Ben Acosta' });
    await expect(conversation).toContainText(t('familyMessages.newCount', { count: 1 }));
    await conversation.getByRole('link', { name: 'Ben Acosta' }).click();
    await expect(page.getByTestId('message').first()).toContainText(question);
    await expect(page.getByTestId('message').first()).toContainText(t('familyMessages.newBadge'));
    await replyToFamily(page, locale, answer);
    await page.goto(`/${locale}/app/messages`);
    await expect(
      page.getByTestId('conversation').filter({ hasText: 'Ben Acosta' }),
    ).not.toContainText(t('familyMessages.newCount', { count: 1 }));

    // The family sees the reply, marked new the first time only.
    await parent.reload();
    const reply = portal.getByTestId('message').filter({ hasText: answer });
    await expect(reply).toContainText(t('familyMessages.newBadge'));
    await parent.reload();
    await expect(portal.getByTestId('message').filter({ hasText: answer })).not.toContainText(
      t('familyMessages.newBadge'),
    );
    await parent.context().close();
  });
}
