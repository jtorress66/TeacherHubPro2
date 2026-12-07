import { describe, expect, it } from 'vitest';
import { chatFacts } from '@thp/domain';
import { amountsIn, barePrices, isCatalogTotal, priceProblem } from './prices.ts';

const facts = chatFacts();

describe('amountsIn', () => {
  it('reads amounts with the sign before or after, thousands and cents in either style', () => {
    expect(amountsIn('$1,080 a year, 9,99 $ or 6 USD, US$4.50 and 1.080 dólares')).toEqual([
      { text: '$1,080', value: 1080 },
      { text: 'US$4.50', value: 4.5 },
      { text: '9,99 $', value: 9.99 },
      { text: '6 USD', value: 6 },
      { text: '1.080 dólares', value: 1080 },
    ]);
  });
});

describe('isCatalogTotal', () => {
  it('accepts a catalog price, times a number of teachers, a month or a year', () => {
    expect(isCatalogTotal(6, facts)).toBe(true);
    expect(isCatalogTotal(90, facts)).toBe(true);
    expect(isCatalogTotal(1080, facts)).toBe(true);
    expect(isCatalogTotal(9.99, facts)).toBe(true);
    expect(isCatalogTotal(0, facts)).toBe(false);
    expect(isCatalogTotal(5.5, facts)).toBe(false);
  });
});

describe('barePrices and priceProblem', () => {
  it('finds a price said without its sign, but not a count of teachers', () => {
    expect(barePrices('The School plan costs 6 per teacher per month.')).toEqual(['6 per teacher']);
    expect(barePrices('The plan is for 15 teachers at our school.')).toEqual([]);
    expect(barePrices('We have 6 teachers per grade.')).toEqual([]);
  });

  it('names what is wrong, or nothing', () => {
    expect(priceProblem('The School plan is $6 per teacher.', facts)).toBeNull();
    expect(priceProblem('The School plan costs 6 per teacher.', facts)).toContain('$ sign');
    expect(priceProblem('It is $5.50 per teacher.', facts)).toContain('$5.50');
  });
});
