import { describe, expect, it } from 'vitest';
import { puertoRicoRows } from '../../packages/domain/src/standards/puerto-rico-codes.ts';
import { mendFormulas } from './formulas.ts';

describe('mendFormulas', () => {
  it('puts back the fractions and exponents the PDF flattens', () => {
    expect(mendFormulas('K.N.4.1', 'Representa la fracción unitaria 1 2 .')).toBe(
      'Representa la fracción unitaria 1/2.',
    );
    expect(mendFormulas('ES.F.32.3', 'la solución de 𝑎𝑏(𝑐𝑡) = 𝑑, donde')).toBe(
      'la solución de ab^(ct) = d, donde',
    );
  });

  it('leaves every other description alone, and says when a formula is not where it was', () => {
    expect(mendFormulas('7.A.9.1', 'x ≥ a y a ≤ x ≤ b')).toBe('x ≥ a y a ≤ x ≤ b');
    expect(() => mendFormulas('K.N.4.1', 'Otra cosa')).toThrow('K.N.4.1');
  });

  const math = puertoRicoRows.filter(([, subject]) => subject === 'math');

  it('has mended every description in the catalog', () => {
    const flat = math.filter(([code, , , , , , text]) => mendFormulas(code, text) !== text);
    expect(flat.map(([code]) => code)).toEqual([]);
  });

  it('leaves no stacked fraction or flattened exponent in the catalog', () => {
    const suspicious = /(?<![\d.,])\d{1,3} \d{1,3}(?!\d)|(?<![\w.])[a-z]{1,2}[23]\b|\)[\dnt]\b/u;
    expect(math.filter((row) => suspicious.test(row[6])).map(([code]) => code)).toEqual([]);
  });
});
