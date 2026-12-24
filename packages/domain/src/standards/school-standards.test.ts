import { describe, expect, it } from 'vitest';
import type { SchoolId, UserId } from '../shared/ids.ts';
import {
  checkStandardRows,
  createSchoolStandards,
  maxOwnStandards,
  readGrades,
  type StandardRowInput,
} from './school-standards.ts';
import { ownList, standardsBook } from './standards-book.ts';
import { citedCodes, placeCodes, removeUnknownCodes } from './standards-list.ts';

const row = (over: Partial<StandardRowInput> = {}): StandardRowInput => ({
  line: 2,
  code: 'REL.3.1',
  description: 'Reconoce los sacramentos',
  subject: 'religion',
  grade: '3',
  category: '',
  ...over,
});
const problems = (...rows: StandardRowInput[]) =>
  checkStandardRows(rows).rows.map(({ problem }) => problem);

describe('readGrades', () => {
  it.each([
    ['3', ['3']],
    ['K', ['K']],
    ['Kínder', ['K']],
    ['Kindergarten', ['K']],
    ['Grado 3', ['3']],
    ['3rd', ['3']],
    ['3-5', ['3', '4', '5']],
    ['3 – 5', ['3', '4', '5']],
    ['3 a 5', ['3', '4', '5']],
    ['3 to 5', ['3', '4', '5']],
    ['K-2', ['K', '1', '2']],
    ['9, 11; 12', ['9', '11', '12']],
    ['12, 9, 9', ['9', '12']],
  ])('reads %s', (text, grades) => {
    expect(readGrades(text)).toEqual(grades);
  });

  it.each(['', '13', '5-3', 'third', '0', '3-'])('does not guess at "%s"', (text) => {
    expect(readGrades(text)).toBeNull();
  });
});

describe('checkStandardRows', () => {
  it('accepts a good row', () => {
    const { rows, standards } = checkStandardRows([row({ category: 'reading' })]);
    expect(rows[0]?.problem).toBeNull();
    expect(standards).toEqual([
      {
        code: 'REL.3.1',
        description: 'Reconoce los sacramentos',
        subject: 'religion',
        grades: ['3'],
        category: 'reading',
      },
    ]);
  });

  it('says what is wrong with each row', () => {
    expect(
      problems(
        row({ code: ' ' }),
        row({ code: 'REL 3 1' }),
        row({ code: 'R'.repeat(41) }),
        row({ code: 'A.1', description: '' }),
        row({ code: 'A.2', description: 'x'.repeat(1001) }),
        row({ code: 'A.3', subject: '' }),
        row({ code: 'A.4', subject: 'Cocina' }),
        row({ code: 'A.5', grade: '' }),
        row({ code: 'A.6', grade: 'tercero' }),
        row({ code: 'A.7', grade: '5-Mar' }),
        row({ code: 'A.8', grade: '3/5/2026' }),
        row({ code: 'A.9', category: 'singing' }),
      ),
    ).toEqual([
      'code_missing',
      'code_spaces',
      'code_long',
      'description_missing',
      'description_long',
      'subject_missing',
      'subject_unknown',
      'grade_missing',
      'grade_unknown',
      'grade_date',
      'grade_date',
      'category_unknown',
    ]);
  });

  it('refuses a comma in a code, which would split it in a plan', () => {
    expect(problems(row({ code: 'REL,3' }))).toEqual(['code_spaces']);
  });

  it('joins the grades of a standard listed once per grade', () => {
    const { rows, standards } = checkStandardRows([
      row({ grade: '4' }),
      row({ line: 3, grade: '3' }),
    ]);
    expect(rows.map((r) => r.problem)).toEqual([null, null]);
    expect(standards).toHaveLength(1);
    expect(standards[0]?.grades).toEqual(['3', '4']);
  });

  it('refuses a code used for two different standards, and says where the first is', () => {
    const { rows } = checkStandardRows([row(), row({ line: 5, description: 'Otra cosa' })]);
    expect(rows[1]).toMatchObject({ line: 5, problem: 'repeated', firstLine: 2 });
    expect(problems(row(), row({ line: 5, subject: 'health' }))).toEqual([null, 'repeated']);
  });
});

const input = {
  schoolId: 'school-1' as SchoolId,
  name: ' Religión, Colegio Riverside ',
  rows: [row(), row({ line: 3, code: 'REL.4.1', grade: '4' })],
  allowed: true,
  by: 'u-1' as UserId,
  now: new Date('2026-12-26T12:00:00Z'),
};

describe('createSchoolStandards', () => {
  it('keeps the list, and who confirmed that the school may use it and when', () => {
    const list = createSchoolStandards(input);
    expect(list).toMatchObject({
      ok: true,
      value: {
        schoolId: 'school-1',
        name: 'Religión, Colegio Riverside',
        confirmedBy: 'u-1',
        confirmedAt: input.now,
      },
    });
    expect(list.ok && list.value.standards).toHaveLength(2);
  });

  it.each([
    [{ name: '' }, 'name', 'required'],
    [{ name: 'x'.repeat(81) }, 'name', 'too_long'],
    [{ allowed: false }, 'allowed', 'required'],
    [{ rows: [] }, 'rows', 'required'],
    [{ rows: [row({ grade: '' })] }, 'rows', 'invalid_format'],
    [
      {
        rows: Array.from({ length: maxOwnStandards + 1 }, (_, i) =>
          row({ code: `A.${String(i)}` }),
        ),
      },
      'rows',
      'out_of_range',
    ],
  ])('refuses %o', (change, field, code) => {
    expect(createSchoolStandards({ ...input, ...change })).toMatchObject({
      ok: false,
      error: { field, code },
    });
  });
});

describe('a school’s book of standards', () => {
  const made = createSchoolStandards({
    ...input,
    rows: [
      row(),
      row({ line: 3, code: 'REL.3.2', category: 'reading' }),
      row({ line: 4, code: '3.N.2.2', description: 'Nuestra versión', subject: 'math' }),
    ],
  });
  if (!made.ok) throw new Error('invalid list');
  const book = standardsBook(made.value);

  it('lists the school’s codes by subject and grade', () => {
    const own = book.lists.own;
    expect(own?.codesFor('religion', '3').map((s) => s.code)).toEqual(['REL.3.1', 'REL.3.2']);
    expect(own?.codesFor('religion', '4')).toEqual([]);
    expect(own?.placeFor('religion', '3')).toEqual({ subject: 'religion', grade: '3' });
    expect(own?.placeFor('art', '3')).toBeNull();
    expect(own?.placesOf('REL.3.1')).toEqual([{ subject: 'religion', grade: '3' }]);
    expect(own?.name).toBe('Religión, Colegio Riverside');
  });

  it('describes the school’s codes, in its own words, and still the official ones', () => {
    expect(book.describe('REL.3.1')).toEqual({
      code: 'REL.3.1',
      source: 'own',
      description: 'Reconoce los sacramentos',
    });
    expect(book.describe('3.N.2.2')).toMatchObject({
      source: 'own',
      description: 'Nuestra versión',
    });
    expect(book.describe('3.LL.ICD.2').source).toBe('puerto_rico');
    expect(book.describe('MINE.9')).toEqual({ code: 'MINE.9', source: 'typed', description: null });
  });

  it('is the official lists alone for a school without its own', () => {
    expect(standardsBook(null).lists.own).toBeUndefined();
    expect(standardsBook(null).describe('REL.3.1').source).toBe('typed');
  });

  it('puts the school’s codes in their category, or with the subject’s other codes', () => {
    expect(placeCodes(['REL.3.1', 'REL.3.2', 'CCSS.Math.Content.4.NF.A.1'], book)).toEqual({
      standards: ['CCSS.Math.Content.4.NF.A.1'],
      domainStandards: { other: ['REL.3.1'], reading: ['REL.3.2'] },
    });
    // A code from a list the school has since replaced is kept, but never as Common Core.
    expect(placeCodes(['OLD.1'], book)).toEqual({
      standards: [],
      domainStandards: { other: ['OLD.1'] },
    });
  });

  it('removes invented codes written like the school’s, and nothing else', () => {
    const text = 'Standards: REL.3.1, REL.9.9. In 3-5 days, read p. 3.1 of A.1';
    expect(citedCodes('own', text, book)).toEqual(['REL.3.1', 'REL.9.9']);
    expect(removeUnknownCodes(text, 'own', book)).toBe(
      'Standards: REL.3.1, . In 3-5 days, read p. 3.1 of A.1',
    );
  });

  it('never treats plain words or numbers as codes', () => {
    const plain = createSchoolStandards({
      ...input,
      rows: [row({ code: 'A' }), row({ line: 3, code: '12' }), row({ line: 4, code: '3.1' })],
    });
    if (!plain.ok) throw new Error('invalid list');
    const text = 'A class of 12 reads 3.1 and 4.2';
    expect(removeUnknownCodes(text, 'own', standardsBook(plain.value))).toBe(text);
    expect(ownList(plain.value).codesFor('religion', '3')).toHaveLength(3);
  });
});
