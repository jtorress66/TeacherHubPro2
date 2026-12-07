import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { makeSuperAdmin, waitingQuoteLead } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

// The worker picks up the job within a minute or so.
const draftWaitMs = 120_000;

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a waiting school quote is flagged; the assistant drafts a letter the founder edits and sends (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await makeSuperAdmin(await signUp(page, locale, uniqueEmail('outreach')));
    const stamp = randomUUID().slice(0, 8);
    const email = await waitingQuoteLead(stamp, locale);

    await page.goto(`/${locale}/app/super-admin/leads?q=${encodeURIComponent(email)}`);
    const lead = page.getByRole('listitem').filter({ hasText: email });
    await expect(lead).toContainText(t('outreach.waiting'));
    await lead.getByRole('button', { name: t('outreach.draft') }).click();

    // The worker drafts it; the page shows the letter to edit.
    const letter = lead.getByRole('region', {
      name: t('outreach.letterFor', { name: 'Ana Ruiz' }),
    });
    await expect(async () => {
      await page.reload();
      await expect(letter).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: draftWaitMs, intervals: [5000] });
    await expect(letter.getByLabel(t('outreach.letter'))).toHaveValue(
      locale === 'es' ? /Hola, Ana/u : /Hi Ana/u,
    );
    expect(await axe(page)).toEqual([]);

    const edited = `${locale === 'es' ? 'Hola, Ana' : 'Hi Ana'} ${stamp}.`;
    await letter.getByLabel(t('outreach.letter')).fill(edited);
    await letter.getByRole('button', { name: t('outreach.send') }).click();
    await expect(
      page.getByRole('status').filter({ hasText: t('outreach.notice_sent') }),
    ).toBeVisible();

    // Sent, signed; the lead is now contacted and no longer waiting.
    await page.goto(`/${locale}/app/super-admin/leads?q=${encodeURIComponent(email)}`);
    await expect(lead).toContainText(t('outreach.sentOn', { date: '' }).trim());
    await expect(lead).not.toContainText(t('outreach.waiting'));
    await expect(lead.getByRole('combobox')).toHaveValue('contacted');
    await page.goto(`/${locale}/dev/mail`);
    const sent = page
      .getByRole('article')
      .filter({ hasText: `To ${email}` })
      .first();
    await expect(sent).toContainText(edited);
    await expect(sent).toContainText('Juan H. Torres');
  });
}
