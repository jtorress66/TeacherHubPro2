import { describe, expect, it } from 'vitest';
import { commonCoreRows } from './common-core-codes.ts';
import { montanaRows } from './montana-codes.ts';
import { newJerseyRows } from './new-jersey-codes.ts';
import { puertoRicoRows } from './puerto-rico-codes.ts';
import { texasRows } from './texas-codes.ts';
import { readTypedCodes } from './typed-codes.ts';
import { washingtonRows } from './washington-codes.ts';

const officialCodes = (): string[] =>
  [commonCoreRows, montanaRows, newJerseyRows, puertoRicoRows, texasRows, washingtonRows].flatMap(
    (rows) => rows.map(([code]) => code),
  );

describe('the codes in a box', () => {
  it('reads codes between commas, semicolons, lines or only spaces', () => {
    const codes = ['3.LS.1.1', '3.LS.1.1a', '3.LS.5'];
    for (const text of [
      '3.LS.1.1, 3.LS.1.1a, 3.LS.5',
      '3.LS.1.1,3.LS.1.1a;3.LS.5',
      '3.LS.1.1\r\n3.LS.1.1a\n\n3.LS.5\n',
      '3.LS.1.1 3.LS.1.1a  3.LS.5',
      '3.LS.1.1，3.LS.1.1a、3.LS.5',
    ]) {
      expect(readTypedCodes(text), text).toEqual(codes);
    }
  });

  it('puts back together a code with a space inside, as phones add after a period', () => {
    for (const text of ['3. LS. 1.1a', '3.LS. 1.1a', '3.LS .1.1a', '3.LS 1.1a', '3.LS.1.1 a']) {
      expect(readTypedCodes(text), text).toEqual(['3.LS.1.1a']);
    }
    expect(readTypedCodes('3.LS. 1.1, 3. LS.1.1a 3.LS. 5')).toEqual([
      '3.LS.1.1',
      '3.LS.1.1a',
      '3.LS.5',
    ]);
    expect(readTypedCodes('CCSS.ELA- Literacy.RL. 1.1')).toEqual(['CCSS.ELA-Literacy.RL.1.1']);
    expect(readTypedCodes('K. CC.A.1')).toEqual(['K.CC.A.1']);
  });

  it('starts a new code after one that ends in a period', () => {
    expect(readTypedCodes('3.LS.1. 3.LS.2.')).toEqual(['3.LS.1', '3.LS.2']);
  });

  it('has none for an empty box', () => {
    expect(readTypedCodes(' , ;\n')).toEqual([]);
  });

  it('never changes a code of an official list, alone or among others', () => {
    const codes = [...new Set(officialCodes())];
    expect(codes.length).toBeGreaterThan(10_000);
    expect(codes.filter((code) => readTypedCodes(code).join('|') !== code)).toEqual([]);
    expect(readTypedCodes(codes.join(', '))).toEqual(codes);
    expect(readTypedCodes(codes.join('\n'))).toEqual(codes);
  });
});
