import { describe, expect, it } from 'vitest';
import { ccCodesFor } from './cc-standards-api.ts';

const codesOf = (params: Record<string, string>) => {
  const result = ccCodesFor(new URLSearchParams(params));
  return result.status === 200 ? result.codes : [];
};

describe('ccCodesFor', () => {
  it('lists a subject and grade’s US Common Core codes with their descriptions', () => {
    const codes = codesOf({ subject: 'math', grade: '4' });
    const fractions = codes.find((c) => c.code === 'CCSS.Math.Content.4.NF.A.1');
    expect(fractions?.description).toContain('fraction');
    // The grade's own codes, and the Math Practice standards that apply to every grade.
    expect(
      codes.every(
        (c) =>
          c.code.startsWith('CCSS.Math.Content.4.') || c.code.startsWith('CCSS.Math.Practice.'),
      ),
    ).toBe(true);
  });

  it('lists high school courses and literacy in science and in history', () => {
    expect(codesOf({ subject: 'math', grade: '9' }).map((c) => c.code)).toContain(
      'CCSS.Math.Content.HSA-CED.A.2',
    );
    expect(codesOf({ subject: 'science', grade: '10' }).map((c) => c.code)).toContain(
      'CCSS.ELA-Literacy.RST.9-10.3',
    );
    expect(codesOf({ subject: 'social_studies', grade: '7' }).map((c) => c.code)).toContain(
      'CCSS.ELA-Literacy.RH.6-8.2',
    );
  });

  it('files each code under the plan category it belongs to', () => {
    const domainOf = (subject: string, grade: string, code: string) =>
      codesOf({ subject, grade }).find((c) => c.code === code)?.domain;
    expect(domainOf('ela', '1', 'CCSS.ELA-Literacy.SL.1.1')).toBe('listening_speaking');
    expect(domainOf('ela', '1', 'CCSS.ELA-Literacy.RF.1.3b')).toBe('foundational_skills');
    expect(domainOf('ela', '4', 'CCSS.ELA-Literacy.RI.4.2')).toBe('reading');
    expect(domainOf('ela', '4', 'CCSS.ELA-Literacy.W.4.1')).toBe('writing');
    expect(domainOf('ela', '4', 'CCSS.ELA-Literacy.L.4.1')).toBe('language');
    expect(domainOf('science', '10', 'CCSS.ELA-Literacy.RST.9-10.3')).toBe('reading');
    expect(domainOf('science', '10', 'CCSS.ELA-Literacy.WHST.9-10.2')).toBe('writing');
    // Math has no language categories: its codes, practices included, go under other standards.
    const math = codesOf({ subject: 'math', grade: '4' });
    expect(math.length).toBeGreaterThan(0);
    expect(math.every((c) => c.domain === 'other')).toBe(true);
  });

  it('refuses an unknown subject or grade', () => {
    expect(ccCodesFor(new URLSearchParams({ subject: 'art', grade: '4' }))).toEqual({
      status: 400,
    });
    expect(ccCodesFor(new URLSearchParams({ subject: 'math', grade: '13' }))).toEqual({
      status: 400,
    });
    expect(ccCodesFor(new URLSearchParams())).toEqual({ status: 400 });
  });
});
