import { describe, expect, it } from 'vitest';
import { stateCodesFor } from './state-standards-api.ts';

const ask = (query: string) => stateCodesFor(new URLSearchParams(query));

describe('a state’s codes for the plan editor', () => {
  it('gives a grade’s codes with their words and plan category', () => {
    const found = ask('list=texas&subject=ela&grade=3');
    expect(found.status === 200 && found.codes[0]).toMatchObject({
      code: 'TEKS.ELAR.3.1.A',
      domain: 'listening_speaking',
    });
  });

  it('gives a high school course’s codes', () => {
    const found = ask('list=texas&subject=math&grade=Geometry');
    expect(found.status === 200 && found.codes.length).toBe(49);
  });

  it('refuses another list, subject, grade or course', () => {
    for (const query of [
      'list=mars&subject=math&grade=3',
      'list=texas&subject=art&grade=3',
      'list=texas&subject=math&grade=10',
      'list=texas&subject=math&grade=Biology',
      'list=texas&subject=math',
    ]) {
      expect(ask(query)).toEqual({ status: 400 });
    }
  });
});
