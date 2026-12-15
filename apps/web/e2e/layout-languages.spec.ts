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

/**
 * Fonts draw a little wider on some computers (Windows, Mac) than in the test browser, so a menu
 * line must fit its space with this much to spare, or it spills into the logo there.
 */
const fontSpare = 1.1;

/** How wide each menu line is, from its first link to its last, and the room the menu has. */
async function menuLines(page: Page): Promise<{ widest: number; room: number }> {
  return page.locator('.m-header nav').evaluate((nav) => {
    const lines = new Map<number, { left: number; right: number }>();
    for (const link of nav.querySelectorAll('a')) {
      const box = link.getBoundingClientRect();
      const top = Math.round(box.top);
      const line = lines.get(top) ?? { left: box.left, right: box.right };
      lines.set(top, {
        left: Math.min(line.left, box.left),
        right: Math.max(line.right, box.right),
      });
    }
    const widths = [...lines.values()].map((line) => line.right - line.left);
    return { widest: Math.max(...widths), room: nav.getBoundingClientRect().width };
  });
}

/** How wide the hero's buttons are side by side (with the gap between them), and their room. */
async function heroButtonsWidth(page: Page): Promise<{ needed: number; room: number }> {
  return page.locator('.hero .actions').evaluate((actions) => {
    const buttons = [...actions.querySelectorAll('a')].map((a) => a.getBoundingClientRect().width);
    const gap = parseFloat(getComputedStyle(actions).columnGap) || 0;
    const needed = buttons.reduce((sum, width) => sum + width, 0) + gap * (buttons.length - 1);
    return { needed, room: actions.getBoundingClientRect().width };
  });
}

/** The home page's shape: rows of the logo, the menu, the two header buttons and the hero buttons. */
async function shape(page: Page, locale: Locale, menuWraps: boolean, sideBySide: boolean) {
  await page.goto(`/${locale}`);
  const header = page.locator('.m-header');
  const nav = header.getByRole('navigation');
  expect(await overlap(page), `${locale}: the menu runs into the logo or buttons`).toBe(0);
  // A phone's menu wraps onto more lines, so only a one-line menu needs room to spare.
  const menu = await menuLines(page);
  if (!menuWraps)
    expect(
      Math.ceil(menu.widest * fontSpare),
      `${locale}: the menu needs more room than it has`,
    ).toBeLessThanOrEqual(Math.floor(menu.room));
  // Side-by-side hero buttons need the same room to spare as the menu.
  if (sideBySide) {
    const hero = await heroButtonsWidth(page);
    expect(
      Math.ceil(hero.needed * fontSpare),
      `${locale}: the hero buttons need more room than they have`,
    ).toBeLessThanOrEqual(Math.floor(hero.room));
  }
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

// 1270 is just wider than the width where the header switches to two rows (79rem).
const screens = [
  { name: 'small laptop', width: 1270 },
  { name: 'laptop', width: 1280 },
  { name: 'wide', width: 1440 },
  { name: 'full HD', width: 1920 },
  { name: 'tablet', width: 900 },
  { name: 'phone', width: 390 },
] as const;

for (const screen of screens) {
  test(`every language has the same home page layout (${screen.name})`, async ({ page }) => {
    await page.setViewportSize({ width: screen.width, height: 900 });
    const wraps = screen.name === 'phone';
    const sideBySide = screen.width >= 1270;
    const english = await shape(page, 'en', wraps, sideBySide);
    for (const locale of locales.filter((l) => l !== 'en')) {
      const theirs = await shape(page, locale, wraps, sideBySide);
      expect(theirs.header, `${locale} header`).toEqual(english.header);
      expect(theirs.heroButtons, `${locale} hero buttons`).toEqual(english.heroButtons);
      // On a phone the menu wraps with its words; wider screens keep it on one line.
      if (!wraps) {
        expect(theirs.menuLinks, `${locale} menu`).toEqual(english.menuLinks);
      }
    }
    if (sideBySide) {
      // A laptop or wider shows one header row and the two hero buttons side by side.
      expect(english.header.every((row) => row === 0)).toBe(true);
      expect(english.heroButtons).toEqual([0, 0]);
    }
  });
}
