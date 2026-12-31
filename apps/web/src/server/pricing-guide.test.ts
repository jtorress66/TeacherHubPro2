import { describe, expect, it } from 'vitest';
import { locales } from '@thp/i18n';
import { aiLimits, planColumns, planDifferences, sharedFeatures } from './pricing-guide.ts';

describe('the plan comparison', () => {
  it('says what changes: teachers from the plan catalog, payment, administration and the start', () => {
    expect(planColumns('en')).toEqual(['Individual', 'School', 'District']);
    expect(planDifferences('en')[0]).toEqual({
      title: 'Teachers',
      cells: ['1 teacher or homeschool family', '10 or more', '100 or more'],
    });
  });

  it('has a text for every column in every language', () => {
    for (const locale of locales) {
      const columns = planColumns(locale).length;
      expect(planDifferences(locale).every((row) => row.cells.length === columns)).toBe(true);
      expect(new Set(sharedFeatures(locale)).size).toBe(8);
    }
  });
});

describe('the AI limits', () => {
  it('state the numbers the app follows', () => {
    const [trial, paid, month] = aiLimits('en');
    expect(trial?.values).toEqual(['25 AI uses']);
    expect(trial?.text).toContain('A Prep Agent week counts as 5');
    expect(paid?.values).toEqual(['No limit on AI uses']);
    expect(month?.values).toEqual(['30 AI pictures', '20 source searches']);
  });
});
