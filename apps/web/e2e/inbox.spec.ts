import { createHmac, randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { inboxEmail, makeSuperAdmin } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

/** The inbox webhook's signing secret in E2E runs (RESEND_INBOUND_SECRET in playwright.config.ts). */
const inboundKey = Buffer.from('e2e inbound signing key, 32 bytes');

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a super admin edits and sends a drafted reply, and dismisses a flagged email (${locale})`, async ({
    page,
  }) => {
    await makeSuperAdmin(await signUp(page, locale, uniqueEmail('inbox')));
    const stamp = randomUUID().slice(0, 8);
    const lead = `ana-${stamp}@school.test`;
    const drafted = await inboxEmail(lead, `Pricing ${stamp}`, { locale });
    const flagged = await inboxEmail(lead, `Sofia ${stamp}`, { flagged: true });
    const refund = await inboxEmail(lead, `Refund ${stamp}`, {
      flagged: true,
      body: 'I was charged twice, I want a refund.',
    });

    await page.goto(`/${locale}/app/super-admin`);
    await page.getByRole('link', { name: t('inbox.nav') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('inbox.title'));
    const email = (subject: string) =>
      page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: subject }) });

    // The draft waits, editable; the flagged one has no draft and says why.
    await expect(email(drafted)).toContainText(t('inbox.drafted'));
    await expect(email(drafted).getByLabel(t('inbox.reply'))).toHaveValue(/\$6/u);
    await expect(email(flagged)).toContainText(t('inbox.flagged'));
    await expect(email(refund)).toContainText(t('inbox.flagged_refund'));
    await expect(email(flagged).getByLabel(t('inbox.reply'))).toHaveValue('');
    expect(await axe(page)).toEqual([]);

    // Send, as edited: it goes to the lead, in the same conversation, signed.
    const edited = `${locale === 'es' ? 'Hola, Ana' : 'Hi Ana'} ${stamp}: $6.`;
    await email(drafted).getByLabel(t('inbox.reply')).fill(edited);
    await email(drafted)
      .getByRole('button', { name: t('inbox.send') })
      .click();
    await expect(page.getByRole('status')).toHaveText(t('inbox.sent'));
    await expect(email(drafted)).toHaveCount(0);

    // An empty reply is refused.
    await email(flagged)
      .getByRole('button', { name: t('inbox.send') })
      .click();
    await expect(page.getByRole('alert').filter({ hasText: t('inbox.emptyBody') })).toBeVisible();

    await email(flagged)
      .getByRole('button', { name: t('inbox.dismiss') })
      .click();
    await expect(email(flagged)).toHaveCount(0);
    const closed = page.getByRole('region', { name: t('inbox.closedTitle') });
    await expect(closed).toContainText(drafted);
    await expect(closed).toContainText(flagged);

    await page.goto(`/${locale}/dev/mail`);
    const sent = page
      .getByRole('article')
      .filter({ hasText: `To ${lead}` })
      .first();
    await expect(sent).toContainText(`Re: ${drafted}`);
    await expect(sent).toContainText(edited);
    await expect(sent).toContainText('Juan H. Torres');
  });
}

test('the inbox webhook accepts only notices signed with its secret', async ({ request }) => {
  const payload = JSON.stringify({ type: 'email.received', data: { email_id: randomUUID() } });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const sign = (key: Buffer) =>
    `v1,${createHmac('sha256', key).update(`msg.${timestamp}.${payload}`).digest('base64')}`;
  const post = (signature: string) =>
    request.post('/api/inbox/webhook', {
      data: payload,
      headers: {
        'content-type': 'application/json',
        'svix-id': 'msg',
        'svix-timestamp': timestamp,
        'svix-signature': signature,
      },
    });

  expect((await post(sign(inboundKey))).status()).toBe(200);
  expect((await post(sign(Buffer.from('a forged key, not the right one!')))).status()).toBe(400);
});
