import { describe, expect, it } from 'vitest';
import { assistantSubjects } from '../assistant/content-request.ts';
import { maxTypedCodeLength } from '../lesson-plans/plan-standards.ts';
import { gradeLevels } from './common-core.ts';
import { focusOnCodes, focusOnRequest } from './standards-focus.ts';
import { chosenCourse } from './chosen-course.ts';
import { courseOfCode } from './state-list.ts';
import { citedCodes, placeCodes, removeUnknownCodes, stateLists } from './standards-list.ts';
import { texasCourses } from './texas-courses.ts';
import { texasRows } from './texas-codes.ts';

const { texas } = stateLists;
const codes = (subject: 'math' | 'ela' | 'science', grade: '3' | '9' | '10', course?: string) =>
  texas.codesFor(subject, grade, course).map((s) => s.code);

describe('the Texas list', () => {
  it('has the state’s words for a code that names its subject and grade', () => {
    expect(texas.find('TEKS.Math.3.4.A')?.description).toBe(
      'solve with fluency one-step and two-step problems involving addition and subtraction within 1,000 using strategies based on place value, properties of operations, and the relationship between addition and subtraction',
    );
    expect(texas.find('3.4.A')).toBeNull();
  });

  it('has English, math, science and social studies in every grade', () => {
    for (const subject of ['ela', 'math', 'science', 'social_studies'] as const) {
      for (const grade of gradeLevels) {
        expect(texas.codesFor(subject, grade).length, `${subject} ${grade}`).toBeGreaterThan(30);
      }
    }
    expect(texas.codesFor('english_language', '3')).toEqual(texas.codesFor('ela', '3'));
    expect(texas.subjects).toEqual(['math', 'ela', 'science', 'social_studies']);
  });

  it('has each code once, short enough for a plan, and recognises it in text', () => {
    expect(new Set(texasRows.map(([code]) => code)).size).toBe(texasRows.length);
    for (const [code] of texasRows) {
      expect(code.length).toBeLessThanOrEqual(maxTypedCodeLength);
      expect(citedCodes('texas', `(${code}).`)).toEqual([code]);
    }
  });

  it('has codes for every course, and no code of a course it does not name', () => {
    const places = new Set(texasRows.map(([, subject, place]) => `${subject}|${place}`));
    for (const course of texasCourses) {
      expect(places.delete(`${course.subject}|${course.id}`), course.name).toBe(true);
    }
    expect(
      [...places].every((p) => (gradeLevels as readonly string[]).includes(p.split('|')[1] ?? '')),
    ).toBe(true);
  });

  it('goes by course in high school: one course when it is known, all of them when it is not', () => {
    const algebra = codes('math', '9', 'Algebra1');
    expect(algebra).toContain('TEKS.Math.Algebra1.2.A');
    expect(algebra.every((code) => code.startsWith('TEKS.Math.Algebra1.'))).toBe(true);
    expect(codes('math', '9')).toEqual(
      expect.arrayContaining([...algebra, 'TEKS.Math.Geometry.2.A']),
    );
    expect(codes('ela', '10').every((code) => code.startsWith('TEKS.ELAR.English2.'))).toBe(true);
    expect(codes('math', '3', 'Algebra1')).toEqual(codes('math', '3'));
  });

  it('is browsed by grade, then by course', () => {
    expect(texas.choicesFor('ela')).toEqual([
      ...['K', '1', '2', '3', '4', '5', '6', '7', '8'],
      ...['English1', 'English2', 'English3', 'English4'],
    ]);
    expect(texas.codesAt('math', 'Geometry')).toEqual(texas.codesFor('math', '10', 'Geometry'));
    expect(texas.codesAt('math', 'English1')).toEqual([]);
  });

  it('puts English codes in their plan category and other subjects in their own box', () => {
    const { standards, domainStandards } = placeCodes([
      ...['TEKS.ELAR.3.1.A', 'TEKS.ELAR.3.2.A.i', 'TEKS.ELAR.3.3.A', 'TEKS.ELAR.3.6.B'],
      ...['TEKS.ELAR.3.11.A', 'TEKS.Math.3.4.A'],
    ]);
    expect(standards).toEqual([]);
    expect(domainStandards).toEqual({
      listening_speaking: ['TEKS.ELAR.3.1.A'],
      foundational_skills: ['TEKS.ELAR.3.2.A.i'],
      language: ['TEKS.ELAR.3.3.A'],
      reading: ['TEKS.ELAR.3.6.B'],
      writing: ['TEKS.ELAR.3.11.A'],
      other: ['TEKS.Math.3.4.A'],
    });
  });

  it('removes an invented Texas code from the AI’s text', () => {
    expect(removeUnknownCodes('Uses TEKS.Math.3.4.A and TEKS.Math.3.99.Z.', 'texas')).toBe(
      'Uses TEKS.Math.3.4.A and .',
    );
  });

  it('opens a plan on its grade or its course, and never guesses a course', () => {
    const asked = { standardsList: 'texas', subject: 'math', grade: '9' } as const;
    expect(focusOnRequest({ ...asked, standardsCourse: 'Geometry' }).places.texas).toEqual({
      subject: 'math',
      grade: 'Geometry',
    });
    expect(focusOnRequest(asked).places.texas).toBeUndefined();
    expect(focusOnCodes(['TEKS.Science.Biology.5.A'], '9')).toMatchObject({
      list: 'texas',
      places: { texas: { subject: 'science', grade: 'Biology' } },
    });
  });

  it('knows the course of a code', () => {
    expect(courseOfCode(texas, 'TEKS.Math.Algebra1.2.A')?.name).toBe('Algebra I');
    expect(courseOfCode(texas, 'TEKS.Math.3.4.A')).toBeNull();
    expect(courseOfCode(texas, 'MY.CODE')).toBeNull();
  });

  it('has nothing for a subject outside the four', () => {
    for (const subject of assistantSubjects.filter(
      (s) => !['math', 'ela', 'english_language', 'science', 'social_studies'].includes(s),
    )) {
      expect(texas.codesFor(subject, '3')).toEqual([]);
      expect(texas.placeFor(subject, '3')).toBeNull();
    }
  });
});

describe('chosenCourse', () => {
  const math9 = { standardsList: 'texas', subject: 'math', grade: '9' } as const;

  it('asks for the course where a grade has several', () => {
    expect(chosenCourse({ ...math9 })).toEqual({
      ok: false,
      error: { field: 'standardsCourse', code: 'required' },
    });
    expect(chosenCourse({ ...math9, course: 'Algebra1' })).toEqual({ ok: true, value: 'Algebra1' });
  });

  it('refuses a course of another subject', () => {
    expect(chosenCourse({ ...math9, course: 'Biology' })).toMatchObject({
      ok: false,
      error: { field: 'standardsCourse', code: 'not_allowed' },
    });
  });

  it('knows the only course a grade has', () => {
    expect(chosenCourse({ ...math9, subject: 'ela' })).toEqual({ ok: true, value: 'English1' });
  });

  it('has none for lists, subjects and grades without courses', () => {
    for (const request of [
      { ...math9, standardsList: 'common_core' },
      { ...math9, standardsList: 'own' },
      { ...math9, subject: 'art' },
      { ...math9, subject: null },
      { ...math9, grade: '3' },
    ] as const) {
      expect(chosenCourse({ ...request, course: 'Algebra1' })).toEqual({ ok: true, value: null });
    }
  });
});
