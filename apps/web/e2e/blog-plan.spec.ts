import { expect, test } from '@playwright/test';
import { createTranslator, localeInfo, type Locale } from '@thp/i18n';
import { makeScheduledPostDue, makeSuperAdmin, resetBlogPlan } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

// The content plan is one plan for the whole blog, so these run one after the other. The worker
// answers with its stand-in replies: this costs nothing and runs offline. It checks the plan and
// the schedule about once a minute, so the waits are long.
test.describe.configure({ mode: 'serial' });

const workerRound = { timeout: 150_000 };

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const other: Locale = locale === 'en' ? 'es' : 'en';

  test(`the assistant drafts the week, a super admin approves a post, and it goes out on schedule (${locale})`, async ({
    page,
    request,
  }) => {
    test.setTimeout(420_000);
    await resetBlogPlan();
    try {
      await makeSuperAdmin(await signUp(page, locale, uniqueEmail('editor')));
      await page.goto(`/${locale}/app/super-admin/blog`);

      // Turn the assistant on: one post and one free resource a week, written in this language
      // and translated.
      const planForm = page.getByRole('form', { name: t('blog.plan.title') });
      await planForm.getByLabel(t('blog.plan.enabled')).check();
      const days = planForm.getByRole('group', { name: t('blog.plan.days') });
      for (const box of await days.getByRole('checkbox').all()) await box.uncheck();
      await days.getByLabel(t('weekdays.Mon')).check();
      const resourceDays = planForm.getByRole('group', { name: t('blog.plan.resourceDays') });
      for (const box of await resourceDays.getByRole('checkbox').all()) await box.uncheck();
      await resourceDays.getByLabel(t('weekdays.Wed')).check();
      await planForm.getByLabel(t('blog.plan.language')).selectOption(locale);
      const translations = planForm.getByRole('group', { name: t('blog.plan.translateTo') });
      for (const box of await translations.getByRole('checkbox').all()) await box.uncheck();
      await translations.getByLabel(localeInfo[other].nativeName).check();
      await planForm.getByRole('button', { name: t('blog.plan.save') }).click();
      await expect(planForm.getByRole('status')).toHaveText(t('blog.plan.saved'));

      // Write drafts now: the worker writes the week's post and resource, in both languages.
      await page.reload();
      const fill = page.getByRole('form', { name: t('blog.plan.fillNow') });
      await fill.getByRole('button', { name: t('blog.plan.fillNow') }).click();
      await expect(fill.getByRole('status')).toHaveText(t('blog.plan.fillRequested'));
      // The list says the assistant is at work and fills in by itself, with no reload.
      const waiting = page.getByRole('region', { name: t('blog.plan.waitingTitle') });
      await expect(waiting.getByRole('status')).toBeVisible();
      await expect(waiting.getByRole('link')).toHaveCount(2, workerRound);
      await expect(waiting.getByRole('status')).toHaveCount(0, workerRound);
      // Blog posts and free resources wait in groups of their own.
      await expect(
        waiting
          .getByRole('list', { name: t('blog.admin.resources') })
          .getByRole('link', { name: /^Local resource/u }),
      ).toBeVisible();
      await expect(
        waiting
          .getByRole('list', { name: t('blog.admin.articles') })
          .getByRole('link', { name: /^Local topic/u }),
      ).toBeVisible();
      await waiting.getByRole('link', { name: /^Local topic/u }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Local topic/u, {
        timeout: 15_000,
      });
      const postId = /\/blog\/([^/?]+)/u.exec(page.url())?.[1] ?? '';
      await expect(
        page
          .getByRole('navigation', { name: t('blog.admin.languages') })
          .getByRole('link', { name: new RegExp(`^${localeInfo[other].nativeName}`) }),
      ).toBeVisible();
      const write = page.getByRole('form', {
        name: t('blog.admin.write', { language: localeInfo[locale].nativeName }),
      });
      const slug = await write.getByLabel(t('blog.admin.slug')).inputValue();

      // Approve and schedule; take it off the schedule; approve it again.
      const approve = page.getByRole('form', { name: t('blog.plan.approve') });
      await approve.getByRole('button', { name: t('blog.plan.approve') }).click();
      await expect(approve.getByRole('button', { name: t('blog.plan.unschedule') })).toBeVisible();
      await approve.getByRole('button', { name: t('blog.plan.unschedule') }).click();
      await expect(approve.getByRole('status')).toHaveText(t('blog.plan.unscheduled'));
      await approve.getByRole('button', { name: t('blog.plan.approve') }).click();
      await expect(approve.getByRole('button', { name: t('blog.plan.unschedule') })).toBeVisible();
      await expect(approve.getByText(/\d/u).first()).toBeVisible();

      // The blog's list shows it under Schedule, no longer waiting.
      await page.goto(`/${locale}/app/super-admin/blog`);
      await expect(
        page.getByRole('region', { name: t('blog.plan.scheduleTitle') }).getByRole('link'),
      ).toHaveCount(1);
      await expect(
        page.getByRole('region', { name: t('blog.plan.waitingTitle') }).getByRole('link'),
      ).toHaveCount(1);

      // When its time comes, the worker publishes the ready versions.
      expect((await request.get(`/${locale}/blog/${slug}`)).status()).toBe(404);
      await makeScheduledPostDue(postId);
      await expect(async () => {
        expect((await request.get(`/${locale}/blog/${slug}`)).status()).toBe(200);
      }).toPass(workerRound);
    } finally {
      await resetBlogPlan();
    }
  });
}
