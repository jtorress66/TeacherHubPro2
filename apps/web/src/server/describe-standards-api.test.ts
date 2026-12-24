import { officialStandards } from '@thp/domain';
import { describe, expect, it } from 'vitest';
import { describedCodes } from './describe-standards-api.ts';

const ask = (codes: string) => describedCodes(new URLSearchParams({ codes }), officialStandards);

describe('describedCodes', () => {
  it('describes the official codes and leaves out the teacher’s own', () => {
    const result = ask('3.AO.PC.6,ESCUELA.7');
    expect(result.status).toBe(200);
    expect(result.status === 200 && Object.keys(result.described)).toEqual(['3.AO.PC.6']);
  });

  it('refuses no codes, an over-long code and too many codes', () => {
    expect(describedCodes(new URLSearchParams(), officialStandards)).toEqual({ status: 400 });
    expect(ask('')).toEqual({ status: 400 });
    expect(ask('x'.repeat(41))).toEqual({ status: 400 });
    expect(ask(Array.from({ length: 201 }, () => 'A.1').join(','))).toEqual({ status: 400 });
  });
});
