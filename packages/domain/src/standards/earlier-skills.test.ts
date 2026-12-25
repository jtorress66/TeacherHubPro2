import { describe, expect, it } from 'vitest';
import type { MapBasis } from './curriculum-map.ts';
import { earlierSkills, linksEarlierSkills } from './earlier-skills.ts';
import { officialStandards } from './standards-list.ts';

const earlier = (code: string, basis: Partial<MapBasis>) =>
  earlierSkills(
    code,
    { standardsList: 'common_core', subject: 'math', grade: '4', course: null, ...basis },
    officialStandards,
  ).map((standard) => standard.code);

describe('standards from the grade before', () => {
  it('finds the same math topic, each standard once without its lettered parts', () => {
    expect(earlier('CCSS.Math.Content.4.NF.A.1', {})).toEqual([
      'CCSS.Math.Content.3.NF.A.1',
      'CCSS.Math.Content.3.NF.A.2',
      'CCSS.Math.Content.3.NF.A.3',
    ]);
  });

  it('finds nothing where the topic starts, in kindergarten or in high school math', () => {
    expect(earlier('CCSS.Math.Content.3.NF.A.1', { grade: '3' })).toEqual([]);
    expect(earlier('CCSS.Math.Content.K.CC.A.1', { grade: 'K' })).toEqual([]);
    expect(earlier('CCSS.Math.Content.HSF-IF.C.8', { grade: '9' })).toEqual([]);
    // Practices are the same in every grade.
    expect(earlier('CCSS.Math.Practice.MP4', {})).toEqual([]);
  });

  it('finds the same reading standard one grade or band before', () => {
    const ela = { subject: 'ela' } as const;
    expect(earlier('CCSS.ELA-Literacy.RL.4.1', ela)).toEqual(['CCSS.ELA-Literacy.RL.3.1']);
    for (const grade of ['9', '10'] as const) {
      expect(earlier('CCSS.ELA-Literacy.RL.9-10.1', { ...ela, grade })).toEqual([
        'CCSS.ELA-Literacy.RL.8.1',
      ]);
    }
  });

  it.each([
    ['washington', 'math', '4', 'M.4.R.NF.4', 'M.3.'],
    ['washington', 'ela', '4', 'ELA.4.R.1', 'ELA.3.R.1'],
    ['washington', 'social_studies', '4', 'C2.4.1', 'C2.3.'],
    ['new_jersey', 'math', '4', '4.NF.A.2', '3.NF.'],
    ['new_jersey', 'ela', '4', 'L.RF.4.3', 'L.RF.3.'],
    ['puerto_rico', 'ela', '4', '4.R.10', '3.R.10'],
    ['puerto_rico', 'spanish', '4', '4.LL.TE.5', '3.LL.TE.5'],
    ['texas', 'ela', '4', 'TEKS.ELAR.4.6.H', 'TEKS.ELAR.3.6.H'],
  ] as const)('links %s %s grade %s: %s', (standardsList, subject, grade, code, start) => {
    const found = earlier(code, { standardsList, subject, grade });
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((one) => one.startsWith(start))).toBe(true);
  });

  it.each([
    // The numbers mean other things in each grade.
    ['texas', 'math', '4', 'TEKS.Math.4.3.E'],
    ['texas', 'ela', '6', 'TEKS.ELAR.6.1.D'],
    ['texas', 'ela', '4', 'TEKS.ELAR.4.2.C'],
    ['puerto_rico', 'math', '4', '4.N.1'],
    ['montana', 'social_studies', '4', 'SS.CG.4.1'],
  ] as const)(
    'suggests nothing where the codes do not say: %s %s %s',
    (list, subject, grade, code) => {
      expect(earlier(code, { standardsList: list, subject, grade })).toEqual([]);
    },
  );

  it('knows which maps can suggest any', () => {
    const basis = {
      standardsList: 'common_core',
      subject: 'math',
      grade: '4',
      course: null,
    } as const;
    const codes = (list: 'common_core' | 'texas') =>
      officialStandards.lists[list]?.codesFor('math', '4').map(({ code }) => code) ?? [];
    expect(linksEarlierSkills(basis, codes('common_core'))).toBe(true);
    expect(linksEarlierSkills({ ...basis, standardsList: 'texas' }, codes('texas'))).toBe(false);
  });
});
