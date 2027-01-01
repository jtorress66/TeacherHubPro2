import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, locales } from '@thp/i18n';
import { toolImage, type FreeToolSlug } from '../../src/server/marketing-pages.ts';
import { takesChapter } from './tour-state.ts';

// Retakes the pictures of the three free tools, with made-up scores and names. Runs with the tour
// (`pnpm tour:capture`), or alone with `TOUR_CHAPTERS=free-tools`.

const publicDir = fileURLToPath(new URL('../../public', import.meta.url));
const chosen = (process.env.TOUR_LOCALES ?? '').split(/[\s,]+/u).filter(Boolean);
const size = { width: 1040, height: 650 } as const;
const names = [
  ...['Sofía', 'Daniel', 'Maya', 'Leo', 'Nina', 'Sam', 'Alex', 'Emma', 'Lucía', 'Noah', 'Ethan'],
  ...['Olivia', 'Mateo', 'Ava', 'Hugo', 'Clara', 'Liam', 'Elena', 'Omar', 'Rosa', 'Felix'],
  ...['Ines', 'Marco', 'Lily'],
];

for (const locale of locales.filter((l) => chosen.length === 0 || chosen.includes(l))) {
  if (!takesChapter('free-tools')) continue;
  test(`the free tools (${locale})`, async ({ browser }) => {
    const t = createTranslator(locale);
    const context = await browser.newContext({
      viewport: size,
      deviceScaleFactor: 1.5,
      locale,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();

    /** The part of the page from this element down, on its own. */
    const save = async (slug: FreeToolSlug, from: ReturnType<Page['locator']>) => {
      await page.addStyleTag({
        content:
          '.m-chat, .m-footer, .notice, section:has(#faq-heading), nav.m-section, .m-cta { display: none !important; }',
      });
      await page.evaluate(() => {
        (document.activeElement as HTMLElement | null)?.blur();
      });
      await from.first().evaluate((element) => {
        window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 16);
      });
      const path = join(publicDir, toolImage(locale, slug));
      mkdirSync(dirname(path), { recursive: true });
      await page.screenshot({ path, type: 'jpeg', quality: 78, animations: 'disabled' });
    };

    await page.goto(`/${locale}/free-tools/grade-calculator`);
    for (const [i, scores] of ['18/20\n19/20', '17/20', '45/50', '28/30'].entries()) {
      await page.locator('.free-category textarea').nth(i).fill(scores);
    }
    await expect(page.getByTestId('grade-result')).toContainText('%');
    await save('grade-calculator', page.locator('.grade-calculator'));

    await page.goto(`/${locale}/free-tools/group-maker`);
    await page.getByLabel(t('marketing.freeTools.names')).fill(names.join('\n'));
    await page.getByLabel(t('marketing.freeTools.howMany')).fill('8');
    await page.getByRole('button', { name: t('marketing.freeTools.make') }).click();
    const groups = page
      .getByRole('region', { name: t('marketing.freeTools.groupName') })
      .getByRole('heading', { level: 3 });
    await expect(groups).toHaveCount(8);
    await save('group-maker', page.locator('.free-split'));

    await page.goto(`/${locale}/free-tools/rubric-maker`);
    await expect(page.getByTestId('rubric-total')).toBeVisible();
    await save('rubric-maker', page.locator('.rubric-grid'));
    await context.close();
  });
}
