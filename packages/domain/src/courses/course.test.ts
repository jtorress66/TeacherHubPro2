import { describe, expect, it } from 'vitest';
import type {
  ClassId,
  CourseAttemptId,
  CourseId,
  CourseLessonId,
  CourseUnitId,
  GameId,
  SchoolId,
  StudentId,
  UserId,
} from '../shared/ids.ts';
import { officialStandards } from '../standards/standards-list.ts';
import { copyCourse } from './course-copy.ts';
import {
  editCourseDetails,
  editOutline,
  withLesson,
  type OutlineChange,
} from './course-outline.ts';
import {
  checkCoursePicture,
  coursePictureKey,
  illustrated,
  type CoursePicture,
} from './course-picture.ts';
import { courseProgress, scoreCourseChecks, type CourseAttempt } from './course-progress.ts';
import {
  courseFromOutline,
  createCourseRequest,
  type CourseRequestInput,
} from './course-request.ts';
import {
  addOwnSource,
  checkLessonContent,
  courseCoverage,
  courseLimits,
  editLesson,
  emptyLesson,
  findLesson,
  lessonsOf,
  lessonWords,
  noSources,
  pictureFilesIn,
  removeSource,
  setReady,
  workNow,
  writeLesson,
  type Course,
  type CourseCheck,
  type CourseLesson,
  type LessonPart,
} from './course.ts';

const now = new Date('2027-01-04T15:00:00Z');
const later = new Date('2027-01-05T15:00:00Z');
const lessonId = (id: string) => id as CourseLessonId;
const unitId = (id: string) => id as CourseUnitId;

const text = (id: string, words = 'A fraction is part of a whole.'): LessonPart => ({
  id,
  kind: 'text',
  text: words,
});
const picture = (overrides: Partial<CoursePicture> = {}): CoursePicture => ({
  id: 'pic-1',
  figure: { kind: 'image', fileId: 'file-1', madeBy: 'teacher' },
  alt: 'A pizza in 4 slices',
  caption: null,
  credit: null,
  ...overrides,
});
const check = (overrides: Partial<CourseCheck> = {}): CourseCheck => ({
  prompt: 'How much is shaded?',
  options: ['1/4', '3/4'],
  answer: 1,
  picture: null,
  ...overrides,
});
const lesson = (id: string, overrides: Partial<CourseLesson> = {}): CourseLesson => ({
  ...emptyLesson(lessonId(id), { title: `Lesson ${id}` }),
  parts: [text('p1')],
  ready: true,
  ...overrides,
});
const course = (overrides: Partial<Course> = {}): Course => ({
  id: 'course-1' as CourseId,
  schoolId: 'school-a' as SchoolId,
  teacherId: 'teacher-1' as UserId,
  title: 'Fractions',
  description: null,
  subject: 'math',
  grade: '3',
  language: 'en',
  standardsList: 'common_core',
  standardsCourse: null,
  inOrder: false,
  units: [
    { id: unitId('u1'), title: 'Unit 1', lessons: [lesson('a'), lesson('b')] },
    { id: unitId('u2'), title: 'Unit 2', lessons: [lesson('c')] },
  ],
  classIds: ['class-1' as ClassId],
  createdAt: now,
  updatedAt: now,
  ...overrides,
});
const outlineOf = (c: Course) => c.units.map((u) => [u.title, ...u.lessons.map((l) => l.id)]);

describe('a course’s outline', () => {
  const change = (c: Course, what: OutlineChange) => editOutline(c, what, later);
  const after = (what: OutlineChange) => {
    const done = change(course(), what);
    return done.ok ? outlineOf(done.value) : done.error;
  };

  it('adds, renames and deletes units', () => {
    expect(after({ kind: 'add_unit', id: unitId('u3'), title: ' Unit 3 ' })).toEqual([
      ['Unit 1', 'a', 'b'],
      ['Unit 2', 'c'],
      ['Unit 3'],
    ]);
    expect(after({ kind: 'rename_unit', unitId: unitId('u2'), title: 'Decimals' })).toContainEqual([
      'Decimals',
      'c',
    ]);
    expect(after({ kind: 'delete_unit', unitId: unitId('u1') })).toEqual([['Unit 2', 'c']]);
    expect(after({ kind: 'add_unit', id: unitId('u3'), title: ' ' })).toEqual({
      field: 'unitTitle',
      code: 'required',
    });
  });

  it('moves a unit past its neighbor, and never off the end', () => {
    const moved = [
      ['Unit 2', 'c'],
      ['Unit 1', 'a', 'b'],
    ];
    expect(after({ kind: 'move_unit', unitId: unitId('u2'), to: 'up' })).toEqual(moved);
    expect(after({ kind: 'move_unit', unitId: unitId('u1'), to: 'down' })).toEqual(moved);
    expect(after({ kind: 'move_unit', unitId: unitId('u1'), to: 'up' })).toEqual(
      outlineOf(course()),
    );
  });

  it('moves a lesson inside its unit, then into the unit beside it', () => {
    const move = (id: string, to: 'up' | 'down') =>
      after({ kind: 'move_lesson', lessonId: lessonId(id), to });
    expect(move('b', 'up')).toEqual([
      ['Unit 1', 'b', 'a'],
      ['Unit 2', 'c'],
    ]);
    expect(move('b', 'down')).toEqual([
      ['Unit 1', 'a'],
      ['Unit 2', 'b', 'c'],
    ]);
    expect(move('c', 'up')).toEqual([['Unit 1', 'a', 'b', 'c'], ['Unit 2']]);
    expect(move('a', 'up')).toEqual(outlineOf(course()));
    expect(move('zz', 'up')).toEqual(outlineOf(course()));
  });

  it('adds an empty lesson that is not ready, and deletes one', () => {
    const added = change(course(), {
      kind: 'add_lesson',
      unitId: unitId('u2'),
      id: lessonId('d'),
      title: 'Halves',
    });
    expect(added.ok && findLesson(added.value, lessonId('d'))).toMatchObject({
      title: 'Halves',
      ready: false,
      parts: [],
    });
    expect(added.ok && added.value.updatedAt).toEqual(later);
    expect(after({ kind: 'delete_lesson', lessonId: lessonId('a') })).toEqual([
      ['Unit 1', 'b'],
      ['Unit 2', 'c'],
    ]);
    expect(
      after({ kind: 'add_lesson', unitId: unitId('zz'), id: lessonId('d'), title: 'x' }),
    ).toMatchObject({ code: 'not_allowed' });
  });

  it('holds a set number of units and lessons', () => {
    const units = Array.from({ length: courseLimits.units.max }, (_, i) => ({
      id: unitId(`u${String(i)}`),
      title: 'U',
      lessons: Array.from({ length: 5 }, (_n, l) => lesson(`${String(i)}-${String(l)}`)),
    }));
    const full = course({ units });
    expect(change(full, { kind: 'add_unit', id: unitId('x'), title: 'x' })).toMatchObject({
      error: { code: 'not_allowed' },
    });
    expect(
      change(full, { kind: 'add_lesson', unitId: unitId('u0'), id: lessonId('x'), title: 'x' }),
    ).toMatchObject({ error: { code: 'not_allowed' } });
  });

  it('changes the course’s own words and its order', () => {
    const edited = editCourseDetails(
      course(),
      { title: ' All about fractions ', description: ' ', inOrder: true },
      later,
    );
    expect(edited).toMatchObject({
      ok: true,
      value: { title: 'All about fractions', description: null, inOrder: true, updatedAt: later },
    });
    expect(
      editCourseDetails(course(), { title: '', description: null, inOrder: false }, later),
    ).toMatchObject({ error: { field: 'title', code: 'required' } });
  });
});

describe('a lesson', () => {
  const content = lesson('a');

  it('keeps its reading in order and drops blank pieces', () => {
    const checked = checkLessonContent({
      ...content,
      parts: [
        text('p1', ' One '),
        text('p2', ' '),
        { id: 'p3', kind: 'picture', picture: picture() },
      ],
      standards: ['X.1', ' X.1 ', ''],
      items: [
        { kind: 'game', id: 'g1' as GameId },
        { kind: 'game', id: 'g1' as GameId },
      ],
    });
    expect(checked.ok && checked.value.parts.map((p) => p.id)).toEqual(['p1', 'p3']);
    expect(checked.ok && checked.value.parts[0]).toMatchObject({ text: 'One' });
    expect(checked.ok && checked.value.standards).toEqual(['X.1']);
    expect(checked.ok && checked.value.items).toHaveLength(1);
  });

  it('says which piece or question has the mistake', () => {
    const error = (overrides: Partial<CourseLesson>) => {
      const checked = checkLessonContent({ ...content, ...overrides });
      return checked.ok ? null : checked.error;
    };
    expect(error({ title: '' })).toMatchObject({ field: 'title', code: 'required' });
    expect(error({ minutes: 1 })).toMatchObject({ field: 'minutes', code: 'out_of_range' });
    expect(error({ parts: [text('p1', 'x'.repeat(4001))] })).toMatchObject({
      field: 'parts.0',
      code: 'too_long',
    });
    expect(
      error({ parts: [{ id: 'p', kind: 'picture', picture: picture({ alt: ' ' }) }] }),
    ).toMatchObject({ field: 'parts.0.alt', code: 'required' });
    expect(error({ parts: [text('../secret')] })).toMatchObject({ code: 'invalid_format' });
    expect(error({ checks: [check({ answer: 5 })] })).toMatchObject({
      field: 'checks.0',
      code: 'required',
    });
    expect(error({ checks: [check(), check({ options: ['1/4'], answer: 0 })] })?.field).toMatch(
      /^checks\.1/u,
    );
    expect(error({ checks: [check({ picture: picture({ alt: '' }) })] })).toMatchObject({
      field: 'checks.0.alt',
    });
    expect(error({ checks: Array.from({ length: 11 }, () => check()) })).toMatchObject({
      field: 'checks',
      code: 'too_long',
    });
  });

  it('keeps the right answer right when blank choices are dropped', () => {
    const checked = checkLessonContent({
      ...content,
      checks: [check({ options: ['', '1/4', ' 3/4 '], answer: 2 })],
    });
    expect(checked.ok && checked.value.checks[0]).toMatchObject({
      options: ['1/4', '3/4'],
      answer: 1,
    });
  });

  it('is ready only with something in it, and stops being ready when emptied', () => {
    const empty = emptyLesson(lessonId('x'), { title: 'Empty' });
    expect(setReady(empty, true)).toMatchObject({ error: { field: 'parts', code: 'required' } });
    const onlyWanted = {
      ...empty,
      parts: [
        {
          id: 'p',
          kind: 'picture' as const,
          picture: picture({ figure: { kind: 'wanted', scene: 'A forest' } }),
        },
      ],
    };
    expect(setReady(onlyWanted, true).ok).toBe(false);
    expect(setReady(content, true)).toMatchObject({ value: { ready: true } });
    expect(setReady(content, false)).toMatchObject({ value: { ready: false } });
    expect(editLesson(content, { ...content, parts: [] })).toMatchObject({
      value: { ready: false },
    });
    expect(editLesson(content, { ...content, title: 'New' })).toMatchObject({
      value: { ready: true, title: 'New' },
    });
  });

  it('written by the AI waits for the teacher, and keeps their goal and materials', () => {
    const own = lesson('a', {
      objective: 'Name fractions',
      items: [{ kind: 'game', id: 'g1' as GameId }],
      writing: 'working',
      writingSince: now,
    });
    const written = writeLesson(own, { parts: [text('n1', 'New words')], checks: [check()] });
    expect(written).toMatchObject({
      value: {
        ready: false,
        byAi: true,
        writing: 'none',
        writingSince: null,
        objective: 'Name fractions',
        items: [{ kind: 'game' }],
      },
    });
    expect(written.ok && lessonWords(written.value)).toBe('New words');
  });

  it('counts work cut off long ago as failed', () => {
    const minutes = (n: number) => new Date(now.getTime() + n * 60_000);
    expect(workNow('working', now, minutes(14))).toBe('working');
    expect(workNow('working', now, minutes(16))).toBe('failed');
    expect(workNow('working', null, now)).toBe('failed');
    expect(workNow('none', null, now)).toBe('none');
  });
});

describe('a lesson’s pictures and sources', () => {
  it('checks a picture’s words, file name and diagram', () => {
    expect(checkCoursePicture('p', picture({ caption: ' ', credit: ' NASA ' }))).toMatchObject({
      value: { caption: null, credit: 'NASA' },
    });
    expect(
      checkCoursePicture('p', picture({ figure: { kind: 'image', fileId: '../x', madeBy: 'ai' } }))
        .ok,
    ).toBe(false);
    expect(
      checkCoursePicture('p', picture({ figure: { kind: 'wanted', scene: ' ' } })),
    ).toMatchObject({ error: { field: 'p.scene' } });
    expect(
      checkCoursePicture(
        'p',
        picture({
          figure: {
            kind: 'diagram',
            diagram: { kind: 'fraction', shape: 'bar', fractions: [{ shaded: 9, parts: 4 }] },
          },
        }),
      ).ok,
    ).toBe(false);
  });

  it('describes a new illustration with the words it was asked for with', () => {
    const before = picture({ caption: 'At noon', credit: 'Our class' });
    expect(illustrated(before, 'file-2', ' A girl walking a dog ')).toEqual({
      ...before,
      figure: { kind: 'image', fileId: 'file-2', madeBy: 'ai' },
      alt: 'A girl walking a dog',
    });
    expect(illustrated(before, 'file-2', 'x'.repeat(400)).alt).toHaveLength(200);
  });

  it('keeps each teacher’s pictures in their school’s files', () => {
    expect(coursePictureKey('s1' as SchoolId, 't1' as UserId, 'f1')).toBe(
      'course-pictures/s1/t1/f1',
    );
  });

  it('adds the teacher’s own sources and takes any source off', () => {
    const start = lesson('a', {
      sources: {
        ...noSources,
        found: [{ title: 'Fractions', url: 'https://www.si.edu/f', site: 'si.edu' }],
      },
    });
    const added = addOwnSource(start, { title: ' Our math book, page 12 ', url: '' });
    expect(added.ok && added.value.sources.own).toEqual([
      { title: 'Our math book, page 12', url: null },
    ]);
    expect(addOwnSource(start, { title: 'x', url: 'javascript:alert(1)' })).toMatchObject({
      error: { field: 'sourceUrl', code: 'invalid_format' },
    });
    expect(addOwnSource(start, { title: '', url: null })).toMatchObject({
      error: { field: 'sourceTitle', code: 'required' },
    });
    if (!added.ok) return;
    const cleared = removeSource(
      removeSource(added.value, { from: 'own', title: 'Our math book, page 12', url: null }),
      { from: 'found', title: 'Fractions', url: 'https://www.si.edu/f' },
    );
    expect(cleared.sources).toMatchObject({ found: [], own: [] });
  });
});

describe('the standards of a course', () => {
  it('says which of the list’s standards it teaches and which are left', () => {
    const c = course({
      units: [
        {
          id: unitId('u1'),
          title: 'Unit 1',
          lessons: [
            lesson('a', { standards: ['CCSS.Math.Content.3.NF.A.1', 'SCHOOL.7'], ready: false }),
          ],
        },
      ],
    });
    const { listed, covered, missing } = courseCoverage(c, officialStandards);
    expect(listed).toBe(true);
    expect(covered.map((s) => s.code)).toEqual(['CCSS.Math.Content.3.NF.A.1', 'SCHOOL.7']);
    expect(covered[0]?.description).toMatch(/fraction/u);
    expect(missing.length).toBeGreaterThan(10);
    expect(missing.map((s) => s.code)).not.toContain('CCSS.Math.Content.3.NF.A.1');
  });

  it('says when the list has none for the subject', () => {
    const c = course({ subject: 'science' });
    expect(courseCoverage(c, officialStandards)).toEqual({
      listed: false,
      covered: [],
      missing: [],
    });
  });
});

describe('asking for a course', () => {
  const input: CourseRequestInput = {
    title: ' Fractions ',
    subject: 'math',
    grade: '3',
    language: 'en',
    standardsList: 'common_core',
  };
  const ask = (overrides: Partial<CourseRequestInput> = {}) =>
    createCourseRequest({ ...input, ...overrides }, officialStandards);

  it('starts with three units of three lessons', () => {
    expect(ask()).toEqual({
      ok: true,
      value: {
        title: 'Fractions',
        subject: 'math',
        grade: '3',
        language: 'en',
        standardsList: 'common_core',
        standardsCourse: null,
        units: 3,
        lessonsPerUnit: 3,
        notes: null,
      },
    });
  });

  it('says what is missing, and never guesses a high school course', () => {
    expect(ask({ title: '' })).toMatchObject({ error: { field: 'title', code: 'required' } });
    expect(ask({ subject: '' })).toMatchObject({ error: { field: 'subject', code: 'required' } });
    expect(ask({ subject: 'magic' })).toMatchObject({ error: { field: 'subject' } });
    expect(ask({ grade: '' })).toMatchObject({ error: { field: 'grade', code: 'required' } });
    expect(ask({ grade: '99' })).toMatchObject({ error: { field: 'grade' } });
    expect(ask({ language: 'xx' })).toMatchObject({ error: { field: 'language' } });
    // The school has no list of its own.
    expect(ask({ standardsList: 'own' })).toMatchObject({ error: { field: 'standardsList' } });
    expect(ask({ standardsList: 'texas', grade: '9' })).toMatchObject({
      error: { field: 'standardsCourse', code: 'required' },
    });
    expect(ask({ units: 9 })).toMatchObject({ error: { field: 'units' } });
    expect(ask({ lessonsPerUnit: 0 })).toMatchObject({ error: { field: 'lessonsPerUnit' } });
    expect(ask({ notes: 'x'.repeat(501) })).toMatchObject({ error: { field: 'notes' } });
  });

  it('becomes a course nobody sees yet', () => {
    const request = ask();
    if (!request.ok) throw new Error('bad request');
    let n = 0;
    const made = courseFromOutline(
      request.value,
      {
        description: 'Parts of a whole.',
        units: [
          {
            title: 'Unit 1',
            lessons: [
              { title: 'Halves', objective: 'Name a half', minutes: 1, standards: ['X.1'] },
              { title: 'Thirds', objective: null, minutes: Number.NaN, standards: [] },
            ],
          },
        ],
      },
      {
        id: 'c' as CourseId,
        schoolId: 's' as SchoolId,
        teacherId: 't' as UserId,
        now,
        nextId: () => `id-${String((n += 1))}`,
      },
    );
    expect(made).toMatchObject({ classIds: [], inOrder: false, description: 'Parts of a whole.' });
    expect(lessonsOf(made)).toMatchObject([
      { title: 'Halves', minutes: 5, standards: ['X.1'], ready: false, parts: [] },
      { title: 'Thirds', minutes: 30, objective: null },
    ]);
    expect(new Set([made.units[0]?.id, ...lessonsOf(made).map((l) => l.id)]).size).toBe(3);
  });
});

describe('a student’s progress in a course', () => {
  const attempt = (id: string, score = 1, total = 1, at = now): CourseAttempt => ({
    id: `at-${id}-${String(score)}` as CourseAttemptId,
    schoolId: 'school-a' as SchoolId,
    courseId: 'course-1' as CourseId,
    lessonId: lessonId(id),
    studentId: 'st-1' as StudentId,
    answers: [],
    score,
    total,
    at,
  });

  it('counts only the lessons that are ready, with the best score of each', () => {
    const c = withLesson(course(), lesson('b', { ready: false }));
    const progress = courseProgress(c, [
      attempt('a', 1, 4),
      attempt('a', 3, 4, later),
      attempt('b', 1, 1),
      attempt('gone', 1, 1),
    ]);
    expect(progress).toMatchObject({ done: 1, total: 2, average: 75, lastActivity: later });
    expect(progress.lessons.map((l) => [l.lesson.id, l.done, l.best])).toEqual([
      ['a', true, 75],
      ['c', false, null],
    ]);
    expect(progress.next?.id).toBe('c');
  });

  it('opens lessons one after another only when the teacher wants it', () => {
    const locks = (inOrder: boolean, attempts: CourseAttempt[]) =>
      courseProgress(course({ inOrder }), attempts).lessons.map((l) => l.locked);
    expect(locks(false, [])).toEqual([false, false, false]);
    expect(locks(true, [])).toEqual([false, true, true]);
    expect(locks(true, [attempt('a')])).toEqual([false, false, true]);
    // A finished lesson stays open even when the teacher later puts one before it.
    expect(locks(true, [attempt('c')])).toEqual([false, true, false]);
  });

  it('has nothing next once every lesson is finished, and no score without questions', () => {
    const all = [attempt('a', 0, 0), attempt('b', 0, 0), attempt('c', 0, 0)];
    expect(courseProgress(course(), all)).toMatchObject({ next: null, done: 3, average: null });
    expect(courseProgress(course({ units: [] }), [])).toMatchObject({
      total: 0,
      next: null,
      lastActivity: null,
    });
  });

  it('scores answers, counting anything missing as wrong', () => {
    const checks = [check(), check({ prompt: 'And now?', answer: 0 }), check({ prompt: 'Last?' })];
    expect(scoreCourseChecks(checks, [1, 1, 'x'])).toEqual({
      score: 1,
      total: 3,
      answers: [1, 1, null],
      corrections: [
        { check: 1, answer: 0, right: '1/4' },
        { check: 2, answer: 1, right: '3/4' },
      ],
    });
  });
});

describe('a copy of a course', () => {
  it('is shared with nobody and has its own lessons and picture files', () => {
    const withFiles = withLesson(
      course(),
      lesson('a', {
        parts: [
          text('p1'),
          { id: 'p2', kind: 'picture', picture: picture() },
          {
            id: 'p3',
            kind: 'picture',
            picture: picture({ figure: { kind: 'image', fileId: 'lost', madeBy: 'ai' } }),
          },
        ],
        sources: { ...noSources, search: 'working', searchedAt: now },
      }),
    );
    let n = 0;
    const copy = copyCourse(withFiles, {
      id: 'course-2' as CourseId,
      title: 'Fractions (copy)',
      now: later,
      nextId: () => `new-${String((n += 1))}`,
      fileCopies: new Map([['file-1', 'file-9']]),
    });
    expect(copy).toMatchObject({ id: 'course-2', title: 'Fractions (copy)', classIds: [] });
    const [first] = lessonsOf(copy);
    expect(first && pictureFilesIn(first)).toEqual(['file-9']);
    expect(first).toMatchObject({ ready: true, sources: { search: 'none' } });
    expect(lessonsOf(copy).every((l) => l.id.startsWith('new-'))).toBe(true);
    // The original keeps its own file.
    const [original] = lessonsOf(withFiles);
    expect(original && pictureFilesIn(original)).toEqual(['file-1', 'lost']);
  });
});
