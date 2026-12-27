import { describe, expect, it } from 'vitest';
import { demoEs } from './catalogs/demo-es.ts';
import { demoIt } from './catalogs/demo-it.ts';

// The product tour speaks to teachers formally. Its lines are read aloud in the videos, so one
// informal line among formal ones is heard.

const linesOf = (value: unknown): string[] =>
  typeof value === 'string'
    ? [value]
    : typeof value === 'object' && value !== null
      ? Object.values(value).flatMap(linesOf)
      : [];

/** Lines whose steps start by telling the teacher what to do, in the informal form. */
const informal = {
  es: /(?<!\p{L})(?:tú|tu|tus|ti|puedes|pides|ves|recuerdas|descargas|apruebas|revisas|guardas)(?!\p{L})|^(?:Publica|Añade|Escribe|Pide|Envía|Guarda|Comparte|Conoce) /iu,
  it: /(?<!\p{L})(?:tuo|tua|tuoi|tue|puoi|approvi|registrarti|creane|passa)(?!\p{L})|^(?:Dividi|Pubblica|Aggiungi|Scrivi|Registra|Condividi|Conosci|Prova|Verifica) /u,
};

describe('the product tour’s formal voice', () => {
  it('says "usted" in every Spanish line', () => {
    expect(linesOf(demoEs).filter((line) => informal.es.test(line))).toEqual([]);
  });

  it('says "Lei" in every Italian line', () => {
    expect(linesOf(demoIt).filter((line) => informal.it.test(line))).toEqual([]);
  });
});
