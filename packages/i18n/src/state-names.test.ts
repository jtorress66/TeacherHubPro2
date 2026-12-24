import { describe, expect, it } from 'vitest';
import { locales } from './locales.ts';
import { stateCodes, stateName } from './state-names.ts';

describe('stateName', () => {
  it('names the 50 states, D.C. and Puerto Rico in every language, each one differently', () => {
    expect(stateCodes).toHaveLength(52);
    for (const locale of locales) {
      const names = stateCodes.map((code) => stateName(locale, code));
      expect(new Set(names).size, locale).toBe(52);
    }
  });

  it('uses a language’s own name where it has one', () => {
    expect(stateName('es', 'NY')).toBe('Nueva York');
    expect(stateName('es', 'TX')).toBe('Texas');
    expect(stateName('zh', 'TX')).toBe('得克萨斯州');
  });
});
