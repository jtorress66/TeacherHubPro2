import { describe, expect, it } from 'vitest';
import { parseEnglish, parseMath, parseSocialStudies } from './washington.ts';

describe('Washington’s English standards', () => {
  it('keeps the lettered parts in the text and leaves out the grades without a standard', () => {
    expect(
      parseEnglish([
        ['Title'],
        ['Original Order', 'Full Code', 'Grade Level', 'Domain', 'Number', 'Standard'],
        ['1', 'ELA.K.R.1', 'K', 'R', '1', 'Students know print.\na.\tTell letters.\nb.\tRead.'],
        ['2', 'ELA.9-10.R.2', '9-10', 'R', '2', 'Not in grades 9-10.'],
        ['2', 'ELA.K.R.6', 'K', 'R', '6', 'Not in K.'],
        ['3', 'ELA.9–10.SLDF.6', '9-10', 'SLDF', '6', 'Students discuss.'],
        ['4', 'ELA.K.RML.1', 'K', 'RML', '1', 'Students ask.'],
      ]),
    ).toEqual([
      ['ELA.K.R.1', 'ela', 'K', 'reading', 'Students know print. a. Tell letters. b. Read.'],
      ['ELA.9-10.SLDF.6', 'ela', '9 10', 'listening_speaking', 'Students discuss.'],
      ['ELA.K.RML.1', 'ela', 'K', 'other', 'Students ask.'],
    ]);
  });
});

describe('Washington’s math standards', () => {
  it('reads high school by course, joining the courses that share the same words', () => {
    const plus =
      'Plus standards are addressed in credits 3 and 4 mathematics in courses\n(+) Use vectors.';
    expect(
      parseMath(
        [['Full Code'], ['M.K.Q.CC.1', 'K', 'Quantity', 'Count.']],
        [
          ['Original Order', 'Full Code'],
          ['1', 'M.HS.R.AREI.7', 'INT 1', 'R', 'Solve linear systems.'],
          ['2', 'M.HS.R.AREI.7', 'ALG 1', 'R', 'Solve linear systems.'],
          ['3', 'M.HS.R.AREI.7', 'HS-3rd Cr+', 'R', 'Solve systems.'],
          ['4', 'M.HS.Q.NVM.1', 'HS-3rd Cr+', 'Q', plus],
        ],
      ),
    ).toEqual([
      ['M.K.Q.CC.1', 'math', 'K', 'other', 'Count.'],
      ['M.HS.R.AREI.7', 'math', 'Integrated1 Algebra1', 'other', 'Solve linear systems.'],
      ['M.HS.R.AREI.7', 'math', 'ThirdCredit', 'other', 'Solve systems.'],
      ['M.HS.Q.NVM.1', 'math', 'ThirdCredit', 'other', '(+) Use vectors.'],
    ]);
  });
});

describe('Washington’s social studies standards', () => {
  it('takes a middle school grade from its heading, and leaves out the cross-references', () => {
    expect(
      parseSocialStudies([
        'By the end of Kindergarten, students will:',
        'SSS1.K.1 State one’s point of view.',
        'SSS1.K.1-4: Pathways 1 (1-4)',
        '(WA) By the end of 7th grade, students will:',
        'C1.6-8.2 Explain the constitution.',
        'C2.6-8. 2 Distinguish the powers of government.',
        'C1.6-8.2: Washington State History: Unit 3',
        'C1.6-8.1 to C1.6-8.2: Washington State History: Unit 1',
        'By the end of 8th grade, students will:',
        'SSS1.6-8.1 Analyze positions.',
        'By the end of 9th/10th grade, students will:',
        'H4.9-10.1 Examine history.',
      ]),
    ).toEqual([
      ['SSS1.K.1', 'social_studies', 'K', 'other', 'State one’s point of view.'],
      ['C1.6-8.2', 'social_studies', '7', 'other', 'Explain the constitution.'],
      ['C2.6-8.2', 'social_studies', '7', 'other', 'Distinguish the powers of government.'],
      ['SSS1.6-8.1', 'social_studies', '6 7 8', 'other', 'Analyze positions.'],
      ['H4.9-10.1', 'social_studies', '9 10', 'other', 'Examine history.'],
    ]);
  });
});
