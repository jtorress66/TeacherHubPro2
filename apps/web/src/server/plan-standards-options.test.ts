import type { PlanBodyInput } from '@thp/domain';
import { describe, expect, it } from 'vitest';
import { describeCodes, standardsOptionsFor } from './plan-standards-options.ts';

const blank: PlanBodyInput = { kind: 'weekly', weeks: [{ weekStart: '2026-12-28' }] };
const school = (schoolList: 'common_core' | 'puerto_rico', body: PlanBodyInput = blank) => ({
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

describe('describeCodes', () => {
  it('describes official codes from any list, and leaves the teacher’s own out', () => {
    const described = describeCodes(['CCSS.Math.Content.4.NF.A.1', '3.AO.PC.6', 'ESCUELA.7']);
    expect(Object.keys(described)).toEqual(['CCSS.Math.Content.4.NF.A.1', '3.AO.PC.6']);
  });
});
