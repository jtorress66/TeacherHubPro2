import { expect, test, type Locator, type Page } from '@playwright/test';
import { locales, type Locale } from '@thp/i18n';

// The site keeps one layout whatever the language: longer words (Spanish, French, Portuguese,
// German) must never push the header's buttons or the home page's buttons onto another row.

/** Which row each element sits on (0, 1, 2 …), from the top of its first box. */
async function rows(locators: readonly Locator[]): Promise<number[]> {
  const tops = await Promise.all(
    locators.map(async (locator) => Math.round((await locator.boundingBox())?.y ?? -1)),
  );
  const distinct = [...new Set(tops)].sort((a, b) => a - b);
  // Boxes a few pixels apart (different heights centred on one line) share a row.
  const rowStarts: number[] = [];
  for (const top of distinct) {
    if (rowStarts.length === 0 || top - (rowStarts.at(-1) ?? 0) > 12) rowStarts.push(top);
  }
  return tops.map((top) => rowStarts.filter((start) => start <= top).length - 1);
}

/** Pixels by which neighbouring header pieces run into each other (0 when they don't). */
async function overlap(page: Page): Promise<number> {
  return page.locator('.m-header').evaluate((header) => {
    const box = (selector: string) => header.querySelector(selector)?.getBoundingClientRect();
    const brand = box('.brand');
    const actions = box('.m-header-actions');
    const links = [...header.querySelectorAll('nav a')].map((a) => a.getBoundingClientRect());
    if (!brand || !actions || links.length === 0) return -1;
    const sameRow = (a: DOMRect, b: DOMRect) => a.top < b.bottom && b.top < a.bottom;
    let worst = 0;
    for (const link of links) {
      if (sameRow(link, brand)) worst = Math.max(worst, brand.right - link.left);
      if (sameRow(link, actions)) worst = Math.max(worst, link.right - actions.left);
    }
    return Math.max(0, Math.round(worst));
  });
}

/** The home page's shape: rows of the logo, the menu, the two header buttons and the hero buttons. */
async function shape(page: Page, locale: Locale) {
  await page.goto(`/${locale}`);
  const header = page.locator('.m-header');
  const nav = header.getByRole('navigation');
  expect(await overlap(page), `${locale}: the menu runs into the logo or buttons`).toBe(0);
  return {
    header: await rows([
      header.locator('.brand'),
      nav,
      ...(await header.locator('.m-header-actions a').all()),
    ]),
    menuLinks: await rows(await nav.getByRole('link').all()),
    heroButtons: await rows(await page.locator('.hero .actions a').all()),
  };
}

const screens = [
  { name: 'laptop', width: 1280 },
  { name: 'wide', width: 1440 },
  { name: 'tablet', width: 900 },
  { name: 'phone', width: 390 },
] as const;

for (const screen of screens) {
  test(`every language has the same home page layout (${screen.name})`, async ({ page }) => {
    await page.setViewportSize({ width: screen.width, height: 900 });
    const english = await shape(page, 'en');
    for (const locale of locales.filter((l) => l !== 'en')) {
      const theirs = await shape(page, locale);
      expect(theirs.header, `${locale} header`).toEqual(english.header);
      expect(theirs.heroButtons, `${locale} hero buttons`).toEqual(english.heroButtons);
      // On a phone the menu wraps with its words; wider screens keep it on one line.
      if (screen.name !== 'phone') {
        expect(theirs.menuLinks, `${locale} menu`).toEqual(english.menuLinks);
      }
    }
    if (screen.width >= 1280) {
      // A laptop or wider shows one header row and the three hero buttons side by side.
      expect(english.header.every((row) => row === 0)).toBe(true);
      expect(english.heroButtons).toEqual([0, 0, 0]);
    }
  });
}
