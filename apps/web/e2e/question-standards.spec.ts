import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { classWithAssignment } from './grading-helpers.ts';
import { signUp, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const fractions = '4.NF.A.1';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a 2.0 preview school tags each question with the standards it tests (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const email = await signUp(page, locale, uniqueEmail('tags'));
    await setPreviewOf(email, true);
    await classWithAssignment(page, locale, 'Fractions quiz');

    // The assignment tests one standard.
    await page.getByLabel(t('standards.assignmentCode')).fill(fractions);
    await page.getByRole('button', { name: t('standards.assignmentAdd') }).click();
    await expect(page.getByRole('list', { name: t('standards.assignmentTitle') })).toContainText(
      fractions,
    );

    // One question, saved in the builder.
    await page.getByRole('link', { name: t('questions.open') }).click();
    const builder = page.getByRole('form', { name: t('questions.title') });
    await builder.getByLabel(t('questions.type')).selectOption('true_false');
    await builder.getByRole('button', { name: t('questions.add') }).click();
    await builder.getByLabel(t('questions.prompt'), { exact: true }).fill('1/2 = 2/4');
    await builder.getByRole('button', { name: t('questions.save') }).click();
    await expect(page.getByRole('status').first()).toHaveText(t('questions.saved'));
    await page.reload();

    // It tests the assignment's standard and one more typed code.
    const tags = page.getByRole('region', { name: t('standards.questionTagsTitle') });
    const first = tags.getByRole('group', { name: t('questions.question', { number: 1 }) });
    await first
      .getByRole('checkbox', { name: new RegExp(fractions.replace(/\./gu, '\\.')) })
      .check();
    await first.getByLabel(t('standards.questionTagsTyped', { number: 1 })).fill('MY.CODE.1');
    await tags.getByRole('button', { name: t('standards.questionTagsSave') }).click();
    await expect(tags.getByRole('status')).toHaveText(t('standards.questionTagsSaved'));
    await expect(first.getByRole('checkbox', { name: /4\.NF\.A\.1/u })).toBeChecked();
    await expect(first.getByRole('checkbox', { name: /MY\.CODE\.1/u })).toBeChecked();
    expect(await axe(page)).toEqual([]);

    // The AI suggests standards (the local stand-in picks the first); the teacher approves.
    await tags
      .getByRole('form', { name: t('standards.suggestButton') })
      .getByRole('button', { name: t('standards.suggestButton') })
      .click();
    await expect(page.getByText(t('standards.suggestDraftNote'))).toBeVisible({ timeout: 30_000 });
    const draft = page.getByRole('form', { name: t('standards.suggestTitle') });
    const suggested = draft.getByRole('group', { name: t('questions.question', { number: 1 }) });
    await expect(suggested.getByRole('checkbox', { name: /4\.NF\.A\.1/u })).toBeChecked();
    await expect(suggested.getByText(t('standards.suggestBadge'))).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await suggested.getByRole('checkbox', { name: /MY\.CODE\.1/u }).uncheck();
    await draft.getByRole('button', { name: t('standards.suggestApprove') }).click();
    await expect(tags.getByRole('status')).toHaveText(t('standards.questionTagsSaved'));
    await expect(first.getByRole('checkbox', { name: /MY\.CODE\.1/u })).not.toBeChecked();

    // The approval is in the Approvals log.
    await page.goto(`/${locale}/app/approvals`);
    await expect(
      page.getByRole('cell', { name: new RegExp(t('activity.action_ai_standards_approved')) }),
    ).toBeVisible();
    await page.goBack();

    // Without the preview, the questions page is as it was.
    await setPreviewOf(email, false);
    await page.reload();
    await expect(page.getByRole('heading', { name: t('standards.questionTagsTitle') })).toHaveCount(
      0,
    );
  });
}
