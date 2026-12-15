import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { resetSampleSchoolLimit } from './database.ts';
import { skipTour } from './helpers.ts';

test.beforeEach(async ({ page }) => {
  await resetSampleSchoolLimit();
  await skipTour(page);
});

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a visitor tries a sample school without signing up (${locale})`, async ({
    page,
    context,
  }) => {
    // From the site's menu to the sample school's page, then into the app.
    await page.goto(`/${locale}`);
    // The hero says what the button opens: a sample school, with no sign-up.
    await expect(
      page.locator('.hero').getByRole('link', { name: t('sampleSchool.tryButton') }),
    ).toHaveAttribute('href', `/${locale}/try`);
    await page
      .getByRole('navigation', { name: t('marketing.nav.label') })
      .getByRole('link', { name: t('sampleSchool.navLink') })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('sampleSchool.title'));
    await page.getByRole('button', { name: t('sampleSchool.start') }).click();

    // The made-up school, its class, and the bar with the time and AI tries left.
    await expect(page.getByTestId('school-name')).toHaveText(t('sampleSchool.schoolName'));
    const bar = page.getByTestId('sample-bar');
    await expect(bar).toContainText(t('sampleSchool.barEnds', { hours: 24 }));
    await expect(bar).toContainText(t('sampleSchool.barPrivate'));
    await expect(page.getByTestId('sample-tries')).toHaveText(
      t('sampleSchool.barTries', { left: 5, total: 5 }),
    );
    await expect(page.getByTestId('plan-badge')).toHaveCount(0);
    await page.getByRole('link', { name: t('nav.classes'), exact: true }).click();
    await expect(page.getByRole('link', { name: t('sample.className') })).toBeVisible();

    // One real AI draft uses one try.
    await page.getByRole('link', { name: t('nav.rubrics'), exact: true }).click();
    const draft = page.getByRole('form', { name: t('rubrics.aiDraft') });
    await draft.getByLabel(t('rubrics.topic')).fill('Volcano poster');
    await draft.getByRole('button', { name: t('rubrics.generate') }).click();
    await expect(page.getByTestId('sample-tries')).toHaveText(
      t('sampleSchool.barTries', { left: 4, total: 5 }),
    );

    // Payments and connections say they come with the free trial.
    await page.getByRole('link', { name: t('nav.billing'), exact: true }).click();
    await expect(page.getByTestId('sample-locked')).toHaveText(t('sampleSchool.locked'));
    await expect(page.getByLabel(t('billing.teachers'))).toHaveCount(0);
    await page.getByRole('link', { name: t('nav.connectedTools'), exact: true }).click();
    await expect(page.getByTestId('sample-locked')).toHaveText(t('sampleSchool.locked'));

    // Once the sample school's session is gone, the app says it has ended.
    await context.clearCookies({ name: 'thp_session' });
    await page.goto(`/${locale}/app`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('sampleSchool.endedTitle'));
    await expect(page.getByRole('button', { name: t('sampleSchool.start') })).toBeVisible();
  });
}

test('the sample bar leads to sign-up for the free trial', async ({ page }) => {
  const t = createTranslator('en');
  await page.goto('/en/try');
  await page.getByRole('button', { name: t('sampleSchool.start') }).click();
  await page.getByRole('button', { name: t('sampleSchool.barTrial') }).click();

  await expect(page).toHaveURL(/\/en\/signup$/u);
  await page.goto('/en/app');
  await expect(page).toHaveURL(/\/en\/login$/u);
});
