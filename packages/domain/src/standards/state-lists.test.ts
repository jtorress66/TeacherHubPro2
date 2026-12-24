import { describe, expect, it } from 'vitest';
import { maxTypedCodeLength } from '../lesson-plans/plan-standards.ts';
import { chosenCourse } from './chosen-course.ts';
import { gradeLevels } from './common-core.ts';
import { focusOnCodes, focusOnRequest } from './standards-focus.ts';
import { officialListIds, stateListIds } from './standards-list-ids.ts';
import { citedCodes, removeUnknownCodes, standardsLists, stateLists } from './standards-list.ts';
import { courseOfCode } from './state-list.ts';

const { washington, new_jersey: newJersey, montana } = stateLists;

/** Every code of a state's list, once each. */
const codesOf = (id: (typeof stateListIds)[number]) => {
  const { subjects, choicesFor, codesAt } = stateLists[id];
  const all = subjects.flatMap((s) => choicesFor(s).flatMap((c) => codesAt(s, c)));
  return [...new Set(all.map(({ code }) => code))];
};

describe('every state’s list', () => {
  it.each(stateListIds)('%s: each code is found, fits a plan and is recognized in a text', (id) => {
    const codes = codesOf(id);
    expect(codes.length).toBeGreaterThan(300);
    for (const code of codes) {
      expect(stateLists[id].find(code)?.description, code).not.toBe('');
      expect(code.length, code).toBeLessThanOrEqual(maxTypedCodeLength);
      expect(citedCodes(id, `Teach (${code}), then rest.`), code).toEqual([code]);
    }
  });

  it.each(stateListIds)('%s: no code means something else in another list', (id) => {
    const others = officialListIds.filter((other) => other !== id);
    const shared = codesOf(id).filter((code) =>
      others.some((other) => standardsLists[other].find(code) !== null),
    );
    expect(shared).toEqual([]);
  });

  it.each(stateListIds)('%s: a made-up code is taken out of a reply', (id) => {
    const [code = ''] = codesOf(id);
    const madeUp = code.replace(/\d+(?=(?:\.[A-Za-z])*$)/u, '97');
    expect(removeUnknownCodes(`Uses ${code} and ${madeUp} today.`, id)).toBe(
      `Uses ${code} and today.`,
    );
  });
});

describe('Washington', () => {
  it('has English, math and social studies in every grade', () => {
    expect(washington.subjects).toEqual(['math', 'ela', 'social_studies']);
    for (const grade of gradeLevels) {
      for (const subject of washington.subjects) {
        expect(washington.codesFor(subject, grade), `${subject} ${grade}`).not.toEqual([]);
      }
    }
  });

  it('asks which high school math course, and gives that course’s own words', () => {
    const ask = { standardsList: 'washington', subject: 'math', grade: '9' } as const;
    expect(chosenCourse(ask)).toEqual({
      ok: false,
      error: expect.objectContaining({ field: 'standardsCourse' }) as unknown,
    });
    expect(chosenCourse({ ...ask, course: 'Algebra1' })).toEqual({ ok: true, value: 'Algebra1' });
    const wordsIn = (course: string) =>
      washington.codesFor('math', '9', course).find((s) => s.code === 'M.HS.Q.FBF.3')?.description;
    expect(wordsIn('Integrated1')).toContain('within linear');
    expect(wordsIn('Algebra2')).not.toContain('within linear');
    // On its own, a code has its general words.
    expect(washington.find('M.HS.Q.FBF.3')?.description).toBe(wordsIn('ThirdCredit'));
  });

  it('names no single course for a code that several courses share', () => {
    expect(washington.placesOf('M.HS.Q.FBF.3').length).toBeGreaterThan(1);
    expect(courseOfCode(washington, 'M.HS.Q.FBF.3')).toBeNull();
    expect(courseOfCode(washington, 'M.HS.Q.NVM.1')?.id).toBe('ThirdCredit');
  });

  it('never guesses the course of codes that several courses share', () => {
    const open = (codes: string[]) => focusOnCodes(codes, '9').places.washington;
    expect(open(['M.HS.DA.SID.6', 'M.HS.Q.ASSE.1'])).toEqual({ subject: 'math', grade: '' });
    expect(open(['M.HS.Q.NVM.1'])).toEqual({ subject: 'math', grade: 'ThirdCredit' });
  });

  it('puts each middle school history standard in its own year', () => {
    const grade = (code: string) => washington.placesOf(code).map((place) => place.grade);
    expect(grade('C1.6-8.1')).toEqual(['6']);
    expect(grade('C1.6-8.2')).toEqual(['7']);
    expect(grade('C1.6-8.3')).toEqual(['8']);
    expect(grade('SSS1.6-8.1')).toEqual(['6', '7', '8']);
  });
});

describe('New Jersey', () => {
  it('has English and math, with their codes as the state writes them', () => {
    expect(newJersey.subjects).toEqual(['math', 'ela']);
    expect(newJersey.find('K.CC.A.1')?.description).toBe('Count to 100 by ones and by tens.');
    expect(newJersey.find('L.RF.K.2.A')).toEqual({
      code: 'L.RF.K.2.A',
      description: 'Recognize and produce rhyming words.',
      domain: 'foundational_skills',
    });
  });

  it('shows the high school math standards in each of grades 9 to 12, with no course to pick', () => {
    const inNinth = newJersey.codesFor('math', '9');
    expect(inNinth.map((s) => s.code)).toContain('N.RN.A.1');
    for (const grade of ['10', '11', '12'] as const) {
      expect(newJersey.codesFor('math', grade)).toEqual(inNinth);
      expect(newJersey.coursesFor('math', grade)).toEqual([]);
    }
  });

  it('opens a plan’s band codes on the class’s grade', () => {
    expect(focusOnCodes(['N.RN.A.1', 'N.RN.A.2'], '11')).toMatchObject({
      list: 'new_jersey',
      places: { new_jersey: { subject: 'math', grade: '11' } },
    });
  });
});

describe('Montana', () => {
  it('has social studies, and computer science under technology', () => {
    expect(montana.subjects).toEqual(['social_studies', 'technology']);
    expect(montana.find('CS.AP.K.1')?.description).toBe('follow step-by-step instructions');
    expect(montana.codesFor('technology', '7').map((s) => s.code)).toContain('CS.K12.1');
    expect(montana.codesFor('math', '7')).toEqual([]);
  });

  it('opens on technology when a teacher asks for it', () => {
    const asked = { standardsList: 'montana', subject: 'technology', grade: '7' } as const;
    expect(focusOnRequest(asked).places.montana).toEqual({ subject: 'technology', grade: '7' });
  });
});
