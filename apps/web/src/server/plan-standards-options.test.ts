import {
  createSchoolStandards,
  officialStandards,
  standardsBook,
  type PlanBodyInput,
  type SchoolId,
  type UserId,
} from '@thp/domain';
import { describe, expect, it } from 'vitest';
import {
  describeCodes,
  presentationStandardsOptions,
  standardsOptionsFor,
} from './plan-standards-options.ts';

const blank: PlanBodyInput = { kind: 'weekly', weeks: [{ weekStart: '2026-12-28' }] };
const school = (
  schoolList: 'common_core' | 'puerto_rico' | 'texas' | 'own',
  body: PlanBodyInput = blank,
) => ({
  book: officialStandards,
  classes: [],
  schoolList,
  body,
});

describe('standardsOptionsFor', () => {
  it('gives each Puerto Rico subject its grades and levels, and each class its grade', () => {
    const options = standardsOptionsFor({
      ...school('common_core'),
      classes: [
        { id: 'class-7', grade: '7' },
        { id: 'class-k', grade: 'Kínder' },
        { id: 'class-none', grade: null },
      ],
    });

    expect(options.pr.english).toContain('7');
    expect(options.pr.science).toEqual(['K', '1', '2', '3', '4', '5', '6', 'intermediate', 'high']);
    expect(options.classGrades).toEqual({ 'class-7': '7', 'class-k': 'K' });
  });

  it('opens an empty plan on the school’s list, without guessing a subject or grade', () => {
    const pr = standardsOptionsFor(school('puerto_rico'));
    expect(pr).toMatchObject({ start: 'pr', places: {}, grade: null, described: {} });
    expect(standardsOptionsFor(school('common_core')).start).toBe('cc');
  });

  it('opens an AI draft on the list, subject and grade asked for, whatever the school’s list', () => {
    const options = standardsOptionsFor({
      ...school('common_core'),
      asked: { standardsList: 'puerto_rico', subject: 'spanish', grade: '3' },
    });
    expect(options.start).toBe('pr');
    // Common Core has no Spanish class, so its list opens on no subject.
    expect(options.places).toEqual({ pr: { subject: 'spanish', grade: '3' } });
    expect(options.grade).toBe('3');
    expect(
      standardsOptionsFor({
        ...school('puerto_rico'),
        asked: { standardsList: 'common_core', subject: 'math', grade: '4' },
      }).start,
    ).toBe('cc');
  });

  it('opens a saved plan on the subject and grade of the codes in all its weeks', () => {
    const { places, described } = standardsOptionsFor(
      school('common_core', {
        kind: 'weekly',
        weeks: [
          { weekStart: '2026-12-28', domainStandards: { reading: ['3.LL.ICD.2', 'MINE.1'] } },
          { weekStart: '2027-01-04', domainStandards: { other: ['3.LL.TE.5'] } },
        ],
      }),
    );
    expect(places.pr).toEqual({ subject: 'spanish', grade: '3' });
    expect(Object.keys(described)).toEqual(['3.LL.ICD.2', '3.LL.TE.5']);
    expect(described['3.LL.ICD.2']).toMatch(/^Narra historias o cuentos/u);
  });

  it('settles a code several grades share by the plan’s grade, then the class’s', () => {
    const body = (grade: string | null): PlanBodyInput => ({
      kind: 'weekly',
      grade,
      weeks: [{ weekStart: '2026-12-28', domainStandards: { other: ['ES.N.1'] } }],
    });
    const open = (grade: string | null) =>
      standardsOptionsFor({
        ...school('puerto_rico', body(grade)),
        classes: [{ id: 'c', grade: 'Grado 12' }],
        classId: 'c',
      });
    expect(open(null).places.pr?.grade).toBe('12');
    expect(open('9').places.pr?.grade).toBe('9');
    expect(open('9').grade).toBe('9');
  });

  it('opens on a state’s course when the teacher chose it, and never guesses one', () => {
    const asked = { standardsList: 'texas', subject: 'math', grade: '9' } as const;
    const open = (more: { standardsCourse?: string } = {}) =>
      standardsOptionsFor({ ...school('texas'), asked: { ...asked, ...more } });
    expect(open({ standardsCourse: 'Algebra1' })).toMatchObject({
      start: 'texas',
      places: { texas: { subject: 'math', grade: 'Algebra1' } },
    });
    expect(open().places.texas).toBeUndefined();
    expect(open().courses.texas.Algebra1).toBe('Algebra I');
    expect(open().texas.ela).toContain('English1');
    expect(open().domains.texas.math).toEqual(['other']);
  });

  it('has nothing to open for a Conversational English plan', () => {
    const options = standardsOptionsFor(
      school('puerto_rico', { kind: 'conversational_english', lessonDate: '2026-12-28' }),
    );
    expect(options).toMatchObject({ places: {}, grade: null });
  });

  it('knows which plan categories each subject has codes in', () => {
    const { domains } = standardsOptionsFor(school('puerto_rico'));
    const language = [
      'listening_speaking',
      'foundational_skills',
      'reading',
      'writing',
      'language',
    ];
    expect(domains.pr.spanish).toEqual(language);
    expect(domains.pr.math).toEqual(['other']);
    expect(domains.cc.ela).toEqual(language);
    expect(domains.cc.math).toEqual(['other']);
  });

  it('gives each US Common Core subject only the grades it has codes for', () => {
    const options = standardsOptionsFor(school('common_core'));
    expect(options.cc.math).toHaveLength(13);
    expect(options.cc.ela[0]).toBe('K');
    // Literacy in science and in history starts in grade 6.
    expect(options.cc.science).toEqual(['6', '7', '8', '9', '10', '11', '12']);
    expect(options.cc.social_studies).toEqual(['6', '7', '8', '9', '10', '11', '12']);
  });
});

describe('standardsOptionsFor, for a school with its own list', () => {
  const row = {
    line: 2,
    code: 'REL.3.1',
    description: 'Sacraments',
    subject: 'religion',
    grade: '3-5',
    category: '',
  };
  const list = createSchoolStandards({
    schoolId: 'school-1' as SchoolId,
    name: 'Religion K-8',
    rows: [
      row,
      { ...row, line: 3, code: 'REL.6.1', grade: '6', category: 'reading' },
      { ...row, line: 4, code: 'ENG.3.1', subject: 'english_language', grade: '3' },
    ],
    allowed: true,
    by: 'u-1' as UserId,
    now: new Date('2026-12-26T12:00:00Z'),
  });
  if (!list.ok) throw new Error('invalid list');
  const book = standardsBook(list.value);

  it('offers its subjects, grades and categories, and opens on it', () => {
    const options = standardsOptionsFor({ ...school('own'), book });
    expect(options).toMatchObject({ start: 'own', ownName: 'Religion K-8' });
    // English is one subject, whichever name the list used.
    expect(options.own).toEqual({ ela: ['3'], religion: ['3', '4', '5', '6'] });
    expect(options.domains.own.religion).toEqual(['reading', 'other']);
  });

  it('opens a plan on what its own codes are about, with what they say', () => {
    const options = standardsOptionsFor({
      ...school('common_core', {
        kind: 'weekly',
        grade: '4',
        weeks: [{ weekStart: '2026-12-28', domainStandards: { other: ['REL.3.1'] } }],
      }),
      book,
    });
    expect(options.start).toBe('own');
    expect(options.places.own).toEqual({ subject: 'religion', grade: '4' });
    expect(options.described).toEqual({ 'REL.3.1': 'Sacraments' });
  });

  it('starts on Common Core when the school no longer has its list', () => {
    const options = standardsOptionsFor(school('own'));
    expect(options).toMatchObject({ start: 'cc', ownName: null, own: {} });
  });
});

describe('describeCodes', () => {
  it('describes official codes from any list, and leaves the teacher’s own out', () => {
    const described = describeCodes(
      ['CCSS.Math.Content.4.NF.A.1', '3.AO.PC.6', 'ESCUELA.7'],
      officialStandards,
    );
    expect(Object.keys(described)).toEqual(['CCSS.Math.Content.4.NF.A.1', '3.AO.PC.6']);
  });
});

describe('presentationStandardsOptions', () => {
  const options = (
    presentation: Parameters<typeof presentationStandardsOptions>[0]['presentation'],
  ) =>
    presentationStandardsOptions({
      presentation,
      classes: [],
      schoolList: 'common_core',
      book: officialStandards,
    });
  const code = 'CCSS.Math.Content.4.NF.A.1';

  it('opens on the subject and grade the AI was asked for', () => {
    const { start, places } = options({ subject: 'math', grade: '4', standards: [] });
    expect(start).toBe('cc');
    expect(places.cc).toMatchObject({ subject: 'math', grade: '4' });
  });

  it('opens on the codes already chosen, and says what each means', () => {
    const { places, described } = options({ subject: 'art', grade: '7', standards: [code] });
    expect(places.cc).toMatchObject({ subject: 'math', grade: '4' });
    expect(described[code]).toContain('fraction');
  });

  it('guesses no subject for a presentation that has none', () => {
    expect(options({ subject: null, grade: null, standards: [] }).places).toEqual({});
  });
});
