import type { Browser } from '@playwright/test';

// A made-up crest for the tour's made-up school (Riverside): a shield with an open book above
// river waves. Drawn here, so no real school's logo is ever shown.
const crest = `
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <rect width="240" height="240" fill="#ffffff"/>
  <path d="M120 18 L206 46 V118 C206 168 170 202 120 222 C70 202 34 168 34 118 V46 Z"
        fill="#0f3d5e" stroke="#d9a520" stroke-width="8"/>
  <path d="M68 92 C88 82 108 84 118 94 V140 C108 130 88 128 68 138 Z" fill="#ffffff"/>
  <path d="M172 92 C152 82 132 84 122 94 V140 C132 130 152 128 172 138 Z" fill="#f3e3b0"/>
  <path d="M58 162 C74 150 90 174 106 162 S138 150 154 162 S182 174 182 162"
        fill="none" stroke="#5ec4e8" stroke-width="8" stroke-linecap="round"/>
  <path d="M70 184 C84 174 98 194 112 184 S140 174 154 184 S170 192 172 186"
        fill="none" stroke="#5ec4e8" stroke-width="7" stroke-linecap="round"/>
  <circle cx="120" cy="60" r="9" fill="#d9a520"/>
</svg>`;

/** The crest as a PNG, ready for the school logo upload. */
export async function riversideCrest(browser: Browser): Promise<Buffer> {
  const page = await browser.newPage({ viewport: { width: 240, height: 240 } });
  await page.setContent(`<body style="margin:0">${crest}</body>`);
  const png = await page.locator('svg').screenshot({ type: 'png' });
  await page.close();
  return png;
}
