import { describe, expect, it } from 'vitest';
import { puertoRicoRows } from '../../packages/domain/src/standards/puerto-rico-codes.ts';
import { mendWords } from './mend.ts';

describe('mendWords', () => {
  it('joins the words the PDFs break, and only those', () => {
    expect(mendWords('Narra cuentos, inclu so fábulas; explica cómo y c ómo.')).toBe(
      'Narra cuentos, incluso fábulas; explica cómo y cómo.',
    );
    expect(mendWords('Explica cuál es el por ciento.')).toBe('Explica cuál es el por ciento.');
    expect(mendWords('inclu soles')).toBe('inclu soles');
  });

  it('has mended every description in the catalog', () => {
    const broken = puertoRicoRows.filter((row) => mendWords(row[6]) !== row[6]);
    expect(broken.map(([code]) => code)).toEqual([]);
  });
});
