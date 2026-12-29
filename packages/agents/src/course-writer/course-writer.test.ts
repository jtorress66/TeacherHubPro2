import { describe, expect, it } from 'vitest';
import { createCourseRequest, officialStandards, type CourseRequestInput } from '@thp/domain';
import type { CourseLessonRequest } from '@thp/ports';
import { FakeLlmClient, unwrap } from '@thp/testing';
import { CourseLessonWriter, reviewCourseLesson } from './course-lesson-writer.ts';
import { CourseOutlineWriter, reviewOutline } from './course-outline-writer.ts';
import { scoreCourseLesson, scoreOutline } from './course-scorecard.ts';

const reply = (value: unknown, stopReason: 'end' | 'max_tokens' = 'end') => ({
  text: typeof value === 'string' ? value : JSON.stringify(value),
  stopReason,
});

const code = 'CCSS.Math.Content.3.NF.A.1';

const requestOf = (overrides: Partial<CourseRequestInput> = {}, book = officialStandards) => ({
  ...unwrap(
    createCourseRequest(
      {
        title: 'Fractions all around us',
        subject: 'math',
        grade: '3',
        language: 'en',
        standardsList: 'common_core',
        units: 2,
        lessonsPerUnit: 1,
        ...overrides,
      },
      book,
    ),
  ),
  book: book,
});

const outline = (standards: string[] = [code]) => ({
  description: 'Equal parts of the things around us.',
  units: ['Parts', 'Lines'].map((title) => ({
    title,
    lessons: [{ title: `${title} of a whole`, goal: 'Name equal parts', minutes: 40, standards }],
  })),
});

describe('the course outline writer', () => {
  it('sends the list’s codes first (cached), then the course asked for', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(outline()));
    const written = await new CourseOutlineWriter(llm).write(requestOf({ notes: 'Use cooking' }));
    expect(written).toMatchObject({
      ok: true,
      value: {
        description: 'Equal parts of the things around us.',
        units: [
          { title: 'Parts', lessons: [{ objective: 'Name equal parts', standards: [code] }] },
          { title: 'Lines' },
        ],
      },
    });
    const [message] = llm.requests[0]?.messages ?? [];
    expect(message?.stablePrefix).toContain(`${code}: `);
    expect(message?.content).toContain('exactly 2 units of exactly 1 lessons');
    expect(message?.content).toContain('The teacher also wants: Use cooking');
    expect(llm.requests[0]?.system).toContain('Never "Students will"');
  });

  it('keeps only codes it was given, and asks again when none was', async () => {
    const mixed = reviewOutline(requestOf(), reply(outline(['CCSS.Math.Content.3.ZZ.9', code])));
    expect(mixed.ok && mixed.value.units[0]?.lessons[0]?.standards).toEqual([code]);
    const invented = outline(['CCSS.Math.Content.3.ZZ.9']);
    expect(reviewOutline(requestOf(), reply(invented)).ok).toBe(false);
    const llm = new FakeLlmClient()
      .replyWith(JSON.stringify(invented))
      .replyWith(JSON.stringify(outline()));
    expect((await new CourseOutlineWriter(llm).write(requestOf())).ok).toBe(true);
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('Copy the codes exactly');
  });

  it('gives no codes at all where the list has none for the subject', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(outline(['MADE.UP.1'])));
    const science = requestOf({ subject: 'science' });
    const written = await new CourseOutlineWriter(llm).write(science);
    expect(written.ok && written.value.units[0]?.lessons[0]?.standards).toEqual([]);
    const [message] = llm.requests[0]?.messages ?? [];
    expect(message?.stablePrefix).toBeUndefined();
    expect(message?.content).toContain('There is no list of standards');
  });

  it('says in plain words what is wrong with an outline', () => {
    const problem = (value: unknown, stop?: 'max_tokens') => {
      const reviewed = reviewOutline(requestOf(), reply(value, stop));
      return reviewed.ok ? '' : reviewed.error;
    };
    expect(problem(outline(), 'max_tokens')).toContain('cut off');
    expect(problem('Sure! Here it is')).toContain('JSON');
    expect(problem({ units: outline().units.slice(1) })).toContain('Plan 2 units');
    expect(problem({ units: [{ title: 'A', lessons: [] }, outline().units[1]] })).toContain(
      'Unit 1 needs',
    );
    expect(
      problem({ units: outline().units.map((u) => ({ ...u, lessons: [{ goal: 'x' }] })) }),
    ).toContain('title');
  });

  it('names the high school course whose codes it may use, and forgives missing minutes', async () => {
    const texas = requestOf({
      grade: '9',
      standardsList: 'texas',
      standardsCourse: 'Algebra1',
      units: 1,
    });
    const listed = 'TEKS.Math.Algebra1.2.A';
    const drafted = {
      units: [{ title: 'Lines', lessons: [{ title: 'Slope', standards: [listed] }] }],
    };
    const llm = new FakeLlmClient().replyWith(JSON.stringify(drafted));
    const written = await new CourseOutlineWriter(llm).write(texas);
    expect(written).toMatchObject({
      ok: true,
      value: {
        description: null,
        units: [{ lessons: [{ objective: null, minutes: Number.NaN, standards: [listed] }] }],
      },
    });
    const prefix = llm.requests[0]?.messages[0]?.stablePrefix ?? '';
    expect(prefix).toContain('Algebra I');
    expect(prefix).not.toContain('TEKS.Math.Geometry');
  });

  it('fails when the AI cannot be reached', async () => {
    const llm = new FakeLlmClient().failWith('unavailable');
    expect(await new CourseOutlineWriter(llm).write(requestOf())).toEqual({
      ok: false,
      error: { code: 'ai_unavailable' },
    });
  });
});

const lessonRequest: CourseLessonRequest = {
  courseTitle: 'Fractions all around us',
  unitTitle: 'Parts',
  subject: 'math',
  grade: '3',
  language: 'en',
  title: 'Parts of a whole',
  objective: 'Name equal parts',
  minutes: 30,
  standards: [{ code, description: 'Understand a fraction 1/b' }],
  before: ['Sharing fairly'],
};

const diagram = (shaded = 3) => ({
  diagram: { kind: 'fraction', shape: 'circle', fractions: [{ shaded, parts: 4 }] },
  alt: 'A circle with 3 of 4 parts shaded',
  caption: null,
});
const scene = (words = 'Friends sharing a pizza') => ({
  illustration: words,
  alt: 'Friends share a pizza',
  caption: 'Equal slices',
});
const questions = [
  { prompt: 'How much is shaded?', options: ['3/4', '1/4'], correct: '3/4' },
  { prompt: 'How many parts are there?', options: ['3', '4'], correct: '4' },
  { prompt: 'Are the parts equal?', options: ['Yes', 'No'], correct: 'Yes' },
];
const lessonJson = (
  parts: unknown[] = [{ text: 'A **fraction** is part of a whole.' }, diagram(), scene()],
) => ({
  parts,
  questions,
});

describe('the course lesson writer', () => {
  it('sends the fixed rules first (cached), then the lesson, and nothing about a student', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(lessonJson()));
    const written = await new CourseLessonWriter(llm).write(lessonRequest);
    expect(written).toMatchObject({
      ok: true,
      value: {
        parts: [
          { kind: 'text' },
          { kind: 'picture', picture: { figure: { kind: 'diagram' }, caption: null } },
          { kind: 'picture', picture: { figure: { kind: 'wanted' } } },
        ],
        checks: [{ answer: 0 }, { answer: 1 }, { answer: 0 }],
      },
    });
    const [message] = llm.requests[0]?.messages ?? [];
    expect(message?.stablePrefix).toContain('"kind": "number_line"');
    expect(message?.content).toContain('Goal: Name equal parts');
    expect(message?.content).toContain(`${code}: Understand a fraction 1/b`);
    expect(message?.content).toContain('Lessons before it, to build on and not repeat: Sharing');
  });

  it('writes a lesson known only by its title', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(lessonJson()));
    await new CourseLessonWriter(llm).write({
      ...lessonRequest,
      objective: null,
      standards: [{ code: 'OUR.7', description: null }],
      before: [],
    });
    await new CourseLessonWriter(llm.replyWith(JSON.stringify(lessonJson()))).write({
      ...lessonRequest,
      standards: [],
    });
    const [first, second] = llm.requests.map((request) => request.messages[0]?.content ?? '');
    expect(first).not.toContain('Goal:');
    expect(first).not.toContain('Lessons before it');
    expect(first).toMatch(/OUR\.7\n/u);
    expect(second).not.toContain('It teaches these standards');
  });

  it('asks once more when a lesson cannot be used, saying why', async () => {
    const llm = new FakeLlmClient()
      .replyWith(JSON.stringify({ ...lessonJson(), questions: [{}, {}, {}] }))
      .replyWith(JSON.stringify(lessonJson()));
    expect((await new CourseLessonWriter(llm).write(lessonRequest)).ok).toBe(true);
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('could not be used');
  });

  it('always comes with an illustration: asked for once more, then made from the topic', async () => {
    const without = JSON.stringify(lessonJson([{ text: 'Words' }, diagram()]));
    const kinds = async (llm: FakeLlmClient) => {
      const written = await new CourseLessonWriter(llm).write(lessonRequest);
      return written.ok
        ? written.value.parts.map((p) => (p.kind === 'text' ? 'text' : p.picture))
        : [];
    };
    const second = new FakeLlmClient().replyWith(without).replyWith(JSON.stringify(lessonJson()));
    expect(await kinds(second)).toHaveLength(3);
    expect(second.requests[1]?.messages.at(-1)?.content).toContain('no "illustration"');

    const never = new FakeLlmClient().replyWith(without).replyWith(without);
    expect((await kinds(never)).at(-1)).toEqual({
      figure: { kind: 'wanted', scene: 'Parts of a whole. Name equal parts' },
      alt: 'Parts of a whole',
      caption: null,
    });
  });

  it('keeps at most one diagram and one illustration', () => {
    const words = { text: 'Words' };
    const reviewed = reviewCourseLesson(
      reply(lessonJson([words, scene(), scene('Another'), diagram(), diagram(1)])),
    );
    expect(
      reviewed.ok &&
        reviewed.value.parts.map((p) => (p.kind === 'text' ? 'text' : p.picture.figure.kind)),
    ).toEqual(['text', 'wanted', 'diagram']);
    // Diagrams never take the illustration's place.
    const last = reviewCourseLesson(reply(lessonJson([words, diagram(), diagram(1), scene()])));
    expect(last.ok && last.value.parts).toHaveLength(3);
  });

  it('leaves out a picture that would draw wrong or has no description, and keeps the lesson', () => {
    const reviewed = reviewCourseLesson(
      reply(lessonJson([{ text: 'Words' }, diagram(9), { ...diagram(), alt: '' }, {}, 'x'])),
    );
    expect(reviewed.ok && reviewed.value.parts).toEqual([{ kind: 'text', text: 'Words' }]);
  });

  it('says in plain words what is wrong with a lesson', () => {
    const problem = (value: unknown, stop?: 'max_tokens') => {
      const reviewed = reviewCourseLesson(reply(value, stop));
      return reviewed.ok ? '' : reviewed.error;
    };
    expect(problem(lessonJson(), 'max_tokens')).toContain('cut off');
    expect(problem('No')).toContain('JSON');
    expect(problem(lessonJson([diagram()]))).toContain('no text');
    expect(problem({ ...lessonJson(), questions: questions.slice(1) })).toContain('3 to 5');
    const wrong = questions.map((q, i) => (i === 1 ? { ...q, correct: 'Five' } : q));
    expect(problem({ ...lessonJson(), questions: wrong })).toContain('checks.1');
  });
});

describe('the course scorecards', () => {
  it('score a good outline and a missing one', () => {
    const request = requestOf();
    const drafted = reviewOutline(request, reply(outline()));
    const expected = { mentions: ['equal parts'], listed: true };
    expect(scoreOutline(request, expected, drafted.ok ? drafted.value : null)).toEqual({
      structure: 1,
      language: 1,
      standards: 1,
      focus: 1,
    });
    expect(scoreOutline(request, expected, null).structure).toBe(0);
    // Codes where the list has none, a missing lesson and another language each cost.
    const value = drafted.ok ? drafted.value : null;
    const spanish = { ...request, language: 'es' as const, units: 3 };
    expect(scoreOutline(spanish, { mentions: [], listed: false }, value)).toEqual({
      structure: 0,
      language: 0,
      standards: 0,
      focus: 1,
    });
  });

  it('score a lesson by its language, topic and pictures', () => {
    const written = reviewCourseLesson(reply(lessonJson()));
    const value = written.ok ? written.value : null;
    expect(scoreCourseLesson(lessonRequest, ['fraction', 'volcano'], value)).toEqual({
      structure: 1,
      language: 1,
      focus: 0.5,
      pictures: 1,
    });
    expect(scoreCourseLesson(lessonRequest, [], null).pictures).toBe(0);
  });
});
