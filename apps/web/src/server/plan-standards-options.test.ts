import { describe, expect, it } from 'vitest';
import { focusOnCodes, focusOnRequest } from '@thp/domain';
import { focusOfPlan, standardsOptionsFor } from './plan-standards-options.ts';

/** A plan with no official codes. */
const nothing = focusOnCodes([], null);

describe('standardsOptionsFor', () => {
  it('gives each Puerto Rico subject its grades and levels, and each class the grade the list starts on', () => {
    const options = standardsOptionsFor(
      [
        { id: 'class-7', grade: '7' },
        { id: 'class-k', grade: 'Kínder' },
        { id: 'class-none', grade: null },
      ],
      'common_core',
      nothing,
    );

    expect(options.pr.english).toContain('7');
    expect(options.pr.science).toEqual(['K', '1', '2', '3', '4', '5', '6', 'intermediate', 'high']);
    expect(options.classGrades).toEqual({ 'class-7': '7', 'class-k': 'K' });
  });

  it('starts the “Choose codes” buttons on the school’s list when it is Puerto Rico', () => {
    expect(standardsOptionsFor([], 'puerto_rico', nothing).start).toBe('pr');
    expect(standardsOptionsFor([], 'common_core', nothing).start).toBe('none');
  });

  it('opens on the list, subject and grade the plan is about, whatever the school’s list', () => {
    const asked = focusOnRequest({ standardsList: 'puerto_rico', subject: 'spanish', grade: '3' });
    const options = standardsOptionsFor([], 'common_core', asked);
    expect(options.start).toBe('pr');
    expect(options.places).toEqual({ pr: { subject: 'spanish', grade: '3' } });
    expect(options.grade).toBe('3');

    // A Common Core plan in a Puerto Rico school does not open on Puerto Rico codes.
    const math = focusOnRequest({ standardsList: 'common_core', subject: 'math', grade: '4' });
    expect(standardsOptionsFor([], 'puerto_rico', math).start).toBe('none');
    // A plan with no official codes opens on the school's list.
    expect(standardsOptionsFor([], 'puerto_rico', nothing).start).toBe('pr');
  });

  it('reads what a saved plan is about from the codes in all its weeks', () => {
    const body = {
      kind: 'weekly',
      weeks: [
        { weekStart: '2026-12-28', domainStandards: { reading: ['3.LL.ICD.2'] } },
        { weekStart: '2027-01-04', domainStandards: { other: ['3.LL.TE.5'] } },
      ],
    } as const;
    expect(focusOfPlan(body, undefined).places.puerto_rico).toEqual({
      subject: 'spanish',
      grade: '3',
    });
    const shared = {
      kind: 'weekly',
      weeks: [{ weekStart: '2026-12-28', standards: ['ES.N.1'] }],
    } as const;
    expect(focusOfPlan(shared, { grade: 'Grado 12' }).places.puerto_rico?.grade).toBe('12');
    const talk = { kind: 'conversational_english', lessonDate: '2026-12-28' } as const;
    expect(focusOfPlan(talk, undefined)).toEqual(nothing);
  });

  it('gives each US Common Core subject only the grades it has codes for', () => {
    const options = standardsOptionsFor([], 'common_core', nothing);
    expect(options.cc.math).toEqual([
      'K',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
      '11',
      '12',
    ]);
    expect(options.cc.ela[0]).toBe('K');
    // Literacy in science and in history starts in grade 6.
    expect(options.cc.science).toEqual(['6', '7', '8', '9', '10', '11', '12']);
    expect(options.cc.social_studies).toEqual(['6', '7', '8', '9', '10', '11', '12']);
  });
});
