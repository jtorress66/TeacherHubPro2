import { describe, expect, it } from 'vitest';
import { productNames } from '../packages/agents/src/drafting/product.ts';
import { catalogs, locales } from '../packages/i18n/src/index.ts';

describe('what TeacherHubPro is called', () => {
  it('is the same on the website and in what the AI writes, in every language', () => {
    for (const locale of locales) {
      expect(productNames[locale], locale).toBe(catalogs[locale].positioning.name);
    }
  });
});
