import { describe, expect, it } from 'vitest';
import {
  coursePictureKey,
  lessonsOf,
  picturesMonthlyAllowance,
  sourcesMonthlyAllowance,
  type AssignmentId,
  type ClassId,
  type Course,
  type CourseId,
  type CourseLesson,
  type CourseLessonId,
  type GameId,
  type LessonContent,
  type PresentationId,
  type User,
} from '@thp/domain';
import {
  aGame,
  anAssignment,
  aPresentation,
  aSource,
  FakeCourseLessonWriter,
  FakeCourseOutlineWriter,
  FakePictureMaker,
  FakeSourceFinder,
  pictureSamples,
} from '@thp/testing';
import {
  AddCourseSource,
  ChangeCourseOutline,
  ChooseClassMap,
  CopyCourse,
  CourseLessonHandler,
  CourseOutlineHandler,
  CoursePictureHandler,
  CourseSourcesHandler,
  CreateClass,
  CreateCourse,
  DeleteCourse,
  FinishCourseLesson,
  GetClassMap,
  GetCourse,
  GetCourseLesson,
  GetCoursePicture,
  GetCourseProgress,
  GetGenerationSources,
  GetStandardsCoverage,
  GetStudentCoursePicture,
  IssueLinks,
  JobHandlerRegistry,
  ListApprovals,
  ListCourses,
  ListStudentCourses,
  OpenStudentCourse,
  OpenStudentCourseLesson,
  OpenStudentCourseSlides,
  RemoveCourseSource,
  RequestCourseLesson,
  RequestCourseOutline,
  RequestCoursePicture,
  RequestCourseSources,
  RunNextJob,
  SetCourseLessonReady,
  ShareCourse,
  UpdateCourseDetails,
  UpdateCourseLesson,
  UploadCoursePicture,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, type World } from './world.ts';

const notFound = { ok: false, error: { code: 'not_found' } };
const nf = 'CCSS.Math.Content.3.NF.A.1';
const [sample] = pictureSamples;
if (sample === undefined) throw new Error('no picture');
const picture = sample.bytes;

const ask = {
  title: 'Fractions',
  subject: 'math',
  grade: '3',
  language: 'en',
  standardsList: 'common_core',
  units: 2,
  lessonsPerUnit: 2,
};

type Overrides = Partial<
  Pick<World, 'courseOutlineWriter' | 'courseLessonWriter' | 'pictureMaker' | 'sourceFinder'>
>;

/** Runs every queued job, with the world's writers or others in their place. */
async function runJobs(world: World, overrides: Overrides = {}) {
  const deps = { ...world, ...overrides };
  const run = new RunNextJob({
    jobs: world.jobs,
    handlers: new JobHandlerRegistry([
      new CourseOutlineHandler(deps),
      new CourseLessonHandler(deps),
      new CoursePictureHandler(deps),
      new CourseSourcesHandler(deps),
    ]),
  });
  const runs: string[] = [];
  for (let next = await run.execute(); next !== 'idle'; next = await run.execute()) runs.push(next);
  return runs;
}

/** A teacher with a class, students’ links and a course the AI outlined: 2 units of 2 lessons. */
async function outlined(world: World, email?: string) {
  const s = await gradedClass(world, email);
  const { actor } = s;
  valueOf(await new RequestCourseOutline(world).execute({ actor, ...ask }));
  await runJobs(world);
  const [summary] = await new ListCourses(world).execute({ actor });
  if (summary === undefined) throw new Error('no course');
  const issued = valueOf(await new IssueLinks(world).execute({ actor, classId: s.cls.id }));
  const token = (name: string) => issued.find((row) => row.student.firstName === name)?.token ?? '';
  const ref = { actor, courseId: summary.id };
  const course = async (): Promise<Course> =>
    valueOf(await new GetCourse(world).execute(ref)).course;
  const lesson = async (index: number): Promise<CourseLesson> => {
    const found = lessonsOf(await course())[index];
    if (found === undefined) throw new Error('no lesson');
    return found;
  };
  return { ...s, ref, token, course, lesson, ana: token('Ana') };
}
type Setup = Awaited<ReturnType<typeof outlined>>;

const textPart = (id: string, text: string) => ({ id, kind: 'text' as const, text });

/** Writes a lesson by hand and says it is ready. */
async function ready(world: World, s: Setup, index: number, content: Partial<LessonContent> = {}) {
  const lesson = await s.lesson(index);
  const ref = { ...s.ref, lessonId: lesson.id };
  valueOf(
    await new UpdateCourseLesson(world).execute({
      ...ref,
      content: { ...lesson, parts: [textPart('p1', `Words ${String(index)}`)], ...content },
    }),
  );
  valueOf(await new SetCourseLessonReady(world).execute({ ...ref, ready: true }));
  return ref;
}

const share = (world: World, s: Setup, classIds: readonly ClassId[] = [s.cls.id]) =>
  new ShareCourse(world).execute({ ...s.ref, classIds });

describe('Courses: starting one', () => {
  it('sends the AI the course asked for and the standards, and nothing about a class', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const [request] = world.courseOutlineWriter.requests;
    expect(request).toMatchObject({ title: 'Fractions', units: 2, lessonsPerUnit: 2, notes: null });
    expect(JSON.stringify({ ...request, book: null })).not.toMatch(/Ciencias|Ana|Zayas/u);
    const course = await s.course();
    expect(course).toMatchObject({ title: 'Fractions', classIds: [], teacherId: s.actor.id });
    expect(lessonsOf(course)).toHaveLength(4);
    expect(lessonsOf(course).every((lesson) => !lesson.ready)).toBe(true);
  });

  it('refuses a course with something missing before any AI runs', async () => {
    const world = makeWorld();
    const { actor } = await gradedClass(world);
    expect(
      await new RequestCourseOutline(world).execute({ actor, ...ask, grade: '' }),
    ).toMatchObject({ error: { field: 'grade', code: 'required' } });
    expect(await runJobs(world)).toEqual([]);
  });

  it('spends one trial AI use on an outline, and leaves no course when the AI fails', async () => {
    const world = makeWorld();
    const { actor } = await gradedClass(world);
    valueOf(await new RequestCourseOutline(world).execute({ actor, ...ask }));
    const courseOutlineWriter = new FakeCourseOutlineWriter('ai_unavailable');
    expect(await runJobs(world, { courseOutlineWriter })).toEqual(['failed']);
    expect(await new ListCourses(world).execute({ actor })).toEqual([]);
    const [subscription] = await world.subscriptions.listBySchool(actor.schoolId);
    expect(subscription?.trialAiUsed).toBe(1);
  });

  it('starts one by hand with named units and no AI', async () => {
    const world = makeWorld();
    const { actor } = await gradedClass(world);
    const course = valueOf(
      await new CreateCourse(world).execute({
        actor,
        ...ask,
        unitName: (n) => `Unidad ${String(n)}`,
      }),
    );
    expect(course.units.map((unit) => [unit.title, unit.lessons.length])).toEqual([
      ['Unidad 1', 0],
      ['Unidad 2', 0],
    ]);
    expect(await runJobs(world)).toEqual([]);
  });
});

describe('Courses: the outline', () => {
  it('says what is left to do, and which standards are covered and missing', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const view = valueOf(await new GetCourse(world).execute(s.ref));
    expect(view.checks).toMatchObject({ empty: 4, toCheck: 0, noStandards: 0, partlyHidden: [] });
    expect(view.coverage.listed).toBe(true);
    expect(view.coverage.covered).toHaveLength(1);
    expect(view.coverage.missing.length).toBeGreaterThan(5);
    expect(view.classes.map((cls) => cls.id)).toEqual([s.cls.id]);
  });

  it('adds a lesson, renames the course, and deletes a lesson with its pictures', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const [unit] = (await s.course()).units;
    if (unit === undefined) throw new Error('no unit');
    const change = new ChangeCourseOutline(world);
    valueOf(
      await change.execute({
        ...s.ref,
        change: { kind: 'add_lesson', unitId: unit.id, title: 'Halves' },
      }),
    );
    valueOf(
      await new UpdateCourseDetails(world).execute({
        ...s.ref,
        title: 'All fractions',
        description: null,
        inOrder: true,
      }),
    );
    expect(await s.course()).toMatchObject({ title: 'All fractions', inOrder: true });
    expect((await s.course()).units[0]?.lessons.at(-1)?.title).toBe('Halves');

    const { fileId } = valueOf(
      await new UploadCoursePicture(world).execute({ actor: s.actor, bytes: picture }),
    );
    const ref = await ready(world, s, 0, {
      parts: [
        {
          id: 'p1',
          kind: 'picture',
          picture: {
            id: 'x',
            figure: { kind: 'image', fileId, madeBy: 'teacher' },
            alt: 'A pizza',
            caption: null,
            credit: null,
          },
        },
      ],
    });
    const key = coursePictureKey(s.actor.schoolId, s.actor.id, fileId);
    expect((await world.files.get(key)).ok).toBe(true);
    valueOf(
      await change.execute({
        ...s.ref,
        change: { kind: 'delete_lesson', lessonId: ref.lessonId },
      }),
    );
    expect((await world.files.get(key)).ok).toBe(false);
  });
});

describe('Courses: the AI writes a lesson', () => {
  it('tells the AI the lesson and its standards, and brings pictures with it', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const second = await s.lesson(1);
    const ref = { ...s.ref, lessonId: second.id };
    expect(await new RequestCourseLesson(world).execute(ref)).toEqual({
      ok: true,
      value: 'started',
    });
    expect(await new RequestCourseLesson(world).execute(ref)).toEqual({
      ok: true,
      value: 'running',
    });
    expect(await runJobs(world)).toEqual(['completed']);
    expect(world.courseLessonWriter.requests).toEqual([
      {
        courseTitle: 'Fractions',
        unitTitle: 'Unit 1',
        subject: 'math',
        grade: '3',
        language: 'en',
        title: second.title,
        objective: 'Know it',
        minutes: 30,
        standards: [{ code: second.standards[0], description: expect.any(String) as string }],
        before: [(await s.lesson(0)).title],
      },
    ]);
    const lesson = await s.lesson(1);
    expect(lesson).toMatchObject({ ready: false, byAi: true, writing: 'none' });
    expect(lesson.parts.map((p) => (p.kind === 'text' ? 'text' : p.picture.figure.kind))).toEqual([
      'text',
      'diagram',
      'image',
    ]);
    expect(lesson.checks).toHaveLength(3);
    expect(world.pictureMaker.scenes).toEqual(['Two friends sharing a pizza in equal slices']);
    const view = valueOf(await new GetCourseLesson(world).execute(ref));
    expect(view).toMatchObject({
      writing: 'none',
      unitTitle: 'Unit 1',
      left: { pictures: picturesMonthlyAllowance - 1, sources: sourcesMonthlyAllowance },
    });
    expect([view.previous?.id, view.next?.id]).toEqual([
      (await s.lesson(0)).id,
      (await s.lesson(2)).id,
    ]);
    // The outline and one lesson with its picture: two trial uses.
    const [subscription] = await world.subscriptions.listBySchool(s.actor.schoolId);
    expect(subscription?.trialAiUsed).toBe(2);
  });

  it('keeps the lesson when its picture cannot be drawn, and gives the illustration back', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const ref = { ...s.ref, lessonId: (await s.lesson(0)).id };
    valueOf(await new RequestCourseLesson(world).execute(ref));
    await runJobs(world, { pictureMaker: new FakePictureMaker('refused') });
    const lesson = await s.lesson(0);
    expect(lesson.parts.at(-1)).toMatchObject({ picture: { figure: { kind: 'wanted' } } });
    const { left } = valueOf(await new GetCourseLesson(world).execute(ref));
    expect(left.pictures).toBe(picturesMonthlyAllowance);
  });

  it('writes on without illustrations once the month’s are used', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    for (let i = 0; i < picturesMonthlyAllowance; i++) {
      await world.courseAi.reserve({
        id: `used-${String(i)}`,
        schoolId: s.actor.schoolId,
        teacherId: s.actor.id,
        kind: 'picture',
        at: world.clock.now(),
        since: new Date(0),
        max: 99,
      });
    }
    const ref = { ...s.ref, lessonId: (await s.lesson(0)).id };
    valueOf(await new RequestCourseLesson(world).execute(ref));
    await runJobs(world);
    expect((await s.lesson(0)).byAi).toBe(true);
    expect(world.pictureMaker.scenes).toEqual([]);
    expect(
      await new RequestCoursePicture(world).execute({ ...ref, pictureId: 'x', scene: 'A forest' }),
    ).toEqual({ ok: false, error: { code: 'pictures_limit' } });
  });

  it('says so when the AI fails, keeps what was there, and can be asked again', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const ref = await ready(world, s, 0);
    valueOf(await new RequestCourseLesson(world).execute(ref));
    // Nobody's changes are lost: the page waits while the AI writes.
    expect(
      await new UpdateCourseLesson(world).execute({ ...ref, content: await s.lesson(0) }),
    ).toMatchObject({ error: { field: 'status' } });
    const courseLessonWriter = new FakeCourseLessonWriter('invalid_output');
    expect(await runJobs(world, { courseLessonWriter })).toEqual(['failed']);
    expect(await s.lesson(0)).toMatchObject({ writing: 'failed', ready: true });
    expect((await s.lesson(0)).parts).toEqual([textPart('p1', 'Words 0')]);
    expect(await new RequestCourseLesson(world).execute(ref)).toMatchObject({ value: 'started' });
  });

  it('takes a lesson back from students until the teacher checks the new writing', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const ref = await ready(world, s, 0);
    await ready(world, s, 1);
    valueOf(await share(world, s));
    valueOf(await new RequestCourseLesson(world).execute(ref));
    await runJobs(world);
    const open = () =>
      new OpenStudentCourseLesson(world).execute({
        token: s.ana,
        ...ref,
        courseId: s.ref.courseId,
      });
    expect(await open()).toEqual(notFound);
    valueOf(await new SetCourseLessonReady(world).execute({ ...ref, ready: true }));
    expect((await open()).ok).toBe(true);
    const { rows } = valueOf(
      await new ListApprovals(world).execute({
        actor: s.actor,
        schoolId: s.actor.schoolId,
        filter: {},
      }),
    );
    expect(rows).toMatchObject([
      {
        event: { action: 'ai_course_lesson_approved' },
        item: { kind: 'title', text: 'Fractions' },
      },
    ]);
  });
});

describe('Courses: one illustration again', () => {
  it('gives the page its file, and the lesson too while it is still being checked', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const ref = { ...s.ref, lessonId: (await s.lesson(0)).id };
    valueOf(await new RequestCourseLesson(world).execute(ref));
    await runJobs(world, { pictureMaker: new FakePictureMaker('unavailable') });
    const part = (await s.lesson(0)).parts.at(-1);
    if (part?.kind !== 'picture') throw new Error('no picture');
    const job = valueOf(
      await new RequestCoursePicture(world).execute({
        ...ref,
        pictureId: part.picture.id,
        scene: ' A fair slice for everyone ',
      }),
    );
    await runJobs(world);
    expect(world.pictureMaker.scenes).toEqual(['A fair slice for everyone']);
    const done = await world.jobs.findForOwner(s.actor.schoolId, s.actor.id, job.id);
    const { fileId } = done?.result as { fileId: string };
    expect((await s.lesson(0)).parts.at(-1)).toMatchObject({
      picture: {
        figure: { kind: 'image', fileId, madeBy: 'ai' },
        alt: 'A fair slice for everyone',
      },
    });
    expect((await new GetCoursePicture(world).execute({ actor: s.actor, fileId })).ok).toBe(true);
    expect(
      await new GetCoursePicture(world).execute({ actor: colleagueOf(s.actor), fileId }),
    ).toEqual(notFound);
    expect(
      await new RequestCoursePicture(world).execute({ ...ref, pictureId: 'x', scene: ' ' }),
    ).toMatchObject({ error: { field: 'scene', code: 'required' } });
  });

  it('never changes a lesson students already see, and gives a failed drawing back', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const ref = await ready(world, s, 0);
    const before = await s.lesson(0);
    const request = { ...ref, pictureId: 'p1', scene: 'A forest' };
    valueOf(await new RequestCoursePicture(world).execute(request));
    await runJobs(world);
    expect(await s.lesson(0)).toEqual(before);
    valueOf(await new RequestCoursePicture(world).execute(request));
    expect(await runJobs(world, { pictureMaker: new FakePictureMaker('refused') })).toEqual([
      'failed',
    ]);
    const { left } = valueOf(await new GetCourseLesson(world).execute(ref));
    expect(left.pictures).toBe(picturesMonthlyAllowance - 1);
  });
});

describe('Courses: sources', () => {
  const find = (world: World, ref: { actor: User; courseId: CourseId; lessonId: CourseLessonId }) =>
    new RequestCourseSources(world).execute(ref);

  it('finds trusted pages for the lesson’s words, and what could not be confirmed', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const empty = { ...s.ref, lessonId: (await s.lesson(1)).id };
    expect(await find(world, empty)).toMatchObject({
      error: { field: 'sources', code: 'required' },
    });
    const ref = await ready(world, s, 0);
    expect(await find(world, ref)).toEqual({ ok: true, value: 'started' });
    expect(await find(world, ref)).toEqual({ ok: true, value: 'running' });
    await runJobs(world);
    expect(world.sourceFinder.requests[0]).toMatchObject({ content: 'Words 0', grade: '3' });
    const { sources } = await s.lesson(0);
    expect(sources).toMatchObject({
      search: 'none',
      found: [aSource()],
      unconfirmed: ['Plants eat soil.'],
    });
    // The same allowance as the AI assistant's.
    await world.generations.save({
      id: 'gen-1' as never,
      schoolId: s.actor.schoolId,
      teacherId: s.actor.id,
      type: 'worksheet',
      subject: 'math',
      grade: '3',
      topic: 'x',
      language: 'en',
      content: 'x',
      createdAt: world.clock.now(),
    });
    const assistant = await new GetGenerationSources(world).execute({
      actor: s.actor,
      generationId: 'gen-1' as never,
    });
    expect(valueOf(assistant).left).toBe(sourcesMonthlyAllowance - 1);
  });

  it('uses what was found before for the same topic, free', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    await find(world, await ready(world, s, 0));
    await runJobs(world);
    const copy = valueOf(await new CopyCourse(world).execute({ ...s.ref, title: 'Fractions' }));
    const [lesson] = lessonsOf(copy);
    if (lesson === undefined) throw new Error('no lesson');
    const ref = { actor: s.actor, courseId: copy.id, lessonId: lesson.id };
    // The copy came with them; without them, they come back at once.
    valueOf(
      await new RemoveCourseSource(world).execute({
        ...ref,
        source: { from: 'found', title: aSource().title, url: aSource().url },
      }),
    );
    expect(await find(world, ref)).toEqual({ ok: true, value: 'found' });
    expect(world.sourceFinder.requests).toHaveLength(1);
    const { left } = valueOf(await new GetCourseLesson(world).execute(ref));
    expect(left.sources).toBe(sourcesMonthlyAllowance - 1);
  });

  it('stops at the month’s limit and gives a failed search back', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const ref = await ready(world, s, 0);
    valueOf(await find(world, ref));
    await runJobs(world, {
      sourceFinder: new FakeSourceFinder({ ok: false, error: { code: 'ai_unavailable' } }),
    });
    expect((await s.lesson(0)).sources.search).toBe('failed');
    const view = valueOf(await new GetCourseLesson(world).execute(ref));
    expect(view).toMatchObject({ searching: 'failed', left: { sources: sourcesMonthlyAllowance } });
    for (let i = 0; i < sourcesMonthlyAllowance; i++) {
      await world.courseAi.reserve({
        id: `used-${String(i)}`,
        schoolId: s.actor.schoolId,
        teacherId: s.actor.id,
        kind: 'sources',
        at: world.clock.now(),
        since: new Date(0),
        max: 99,
      });
    }
    expect(await find(world, ref)).toEqual({ ok: false, error: { code: 'sources_limit' } });
  });

  it('keeps what it had when a new search finds no trusted page', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const ref = await ready(world, s, 0);
    valueOf(await find(world, ref));
    await runJobs(world);
    valueOf(await find(world, ref));
    await runJobs(world, {
      sourceFinder: new FakeSourceFinder({ ok: true, value: { sources: [], unconfirmed: [] } }),
    });
    expect((await s.lesson(0)).sources).toMatchObject({ search: 'failed', found: [aSource()] });
  });

  it('adds the teacher’s own source for free', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const ref = { ...s.ref, lessonId: (await s.lesson(0)).id };
    valueOf(await new AddCourseSource(world).execute({ ...ref, title: 'Our book', url: null }));
    expect(
      await new AddCourseSource(world).execute({ ...ref, title: 'Bad', url: 'nope' }),
    ).toMatchObject({ error: { field: 'sourceUrl' } });
    expect((await s.lesson(0)).sources.own).toEqual([{ title: 'Our book', url: null }]);
  });
});

describe('Courses: sharing', () => {
  it('needs a ready lesson and a class of the teacher’s', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    expect(await share(world, s)).toMatchObject({ error: { field: 'classIds', code: 'required' } });
    await ready(world, s, 0);
    expect(await share(world, s, ['other' as ClassId])).toMatchObject({
      error: { field: 'classIds', code: 'not_allowed' },
    });
    expect((await share(world, s)).ok).toBe(true);
    expect(valueOf(await new ListStudentCourses(world).execute({ token: s.ana }))).toHaveLength(1);
    // With no class left, students stop seeing it.
    expect((await share(world, s, [])).ok).toBe(true);
    expect(valueOf(await new ListStudentCourses(world).execute({ token: s.ana }))).toEqual([]);
  });

  it('plans its standards on the class’s curriculum map, never as taught', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    await ready(world, s, 0, { standards: [nf] });
    const { actor } = s;
    const classId = s.cls.id;
    const school = await world.schools.findById(actor.schoolId);
    if (school === null) throw new Error('no school');
    await world.schools.save({ ...school, preview: true });
    valueOf(
      await new ChooseClassMap(world).execute({
        actor,
        classId,
        choice: { standardsList: 'common_core', subject: 'math', grade: '3' },
      }),
    );
    const row = async () => {
      const view = valueOf(
        await new GetClassMap(world).execute({ actor, classId, timeZone: 'UTC' }),
      );
      return view.chosen?.map.rows.find(({ standard }) => standard.code === nf);
    };
    expect(await row()).toMatchObject({ planned: false, courses: 0 });
    valueOf(await share(world, s));
    expect(await row()).toMatchObject({ planned: true, courses: 1, taughtOn: null, tested: false });
    const coverage = valueOf(await new GetStandardsCoverage(world).execute({ actor, classId }));
    expect(coverage.rows.find(({ standard }) => standard.code === nf)?.courses).toBe(1);
  });
});

describe('Courses: what a student sees', () => {
  it('shows only ready lessons, in order, without answers or notes for the teacher', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const check = { prompt: 'Which?', options: ['A half', 'A third'], answer: 1, picture: null };
    const wanted = {
      id: 'p2',
      kind: 'picture' as const,
      picture: {
        id: 'w',
        figure: { kind: 'wanted' as const, scene: 'Later' },
        alt: 'x',
        caption: null,
        credit: null,
      },
    };
    const first = await ready(world, s, 0, {
      parts: [textPart('p1', 'Read'), wanted],
      checks: [check],
    });
    await ready(world, s, 2);
    valueOf(await share(world, s));
    valueOf(
      await new UpdateCourseDetails(world).execute({
        ...s.ref,
        title: 'Fractions',
        description: 'Parts',
        inOrder: true,
      }),
    );
    const key = { token: s.ana, courseId: s.ref.courseId };
    const view = valueOf(await new OpenStudentCourse(world).execute(key));
    expect(view).toMatchObject({ done: 0, total: 2, next: { id: first.lessonId } });
    expect(view.units.map((unit) => unit.lessons.map((l) => l.locked))).toEqual([[false], [true]]);

    const lesson = valueOf(
      await new OpenStudentCourseLesson(world).execute({ ...key, lessonId: first.lessonId }),
    );
    expect(lesson).toMatchObject({ number: 1, total: 2, done: false, next: null });
    expect(lesson.lesson.parts.map((p) => p.id)).toEqual(['p1']);
    expect(lesson.lesson.checks).toEqual([
      { prompt: 'Which?', options: ['A half', 'A third'], picture: null },
    ]);
    expect(JSON.stringify(lesson)).not.toContain('"answer"');

    const locked = { ...key, lessonId: (await s.lesson(2)).id };
    expect(await new OpenStudentCourseLesson(world).execute(locked)).toEqual(notFound);
    expect(await new FinishCourseLesson(world).execute({ ...locked, answers: [] })).toEqual(
      notFound,
    );

    const finish = (lessonId: CourseLessonId, answers: unknown[]) =>
      new FinishCourseLesson(world).execute({ ...key, lessonId, answers });
    expect(valueOf(await finish(first.lessonId, [0]))).toMatchObject({
      score: 0,
      total: 1,
      corrections: [{ check: 0, answer: 1, right: 'A third' }],
      next: { id: locked.lessonId },
      courseDone: false,
    });
    valueOf(await finish(first.lessonId, [1]));
    expect(valueOf(await finish(locked.lessonId, []))).toMatchObject({
      total: 0,
      next: null,
      courseDone: true,
    });

    const progress = valueOf(await new GetCourseProgress(world).execute(s.ref));
    const row = (name: string) => progress.students.find((student) => student.firstName === name);
    expect(row('Ana')).toMatchObject({
      progress: { done: 2, total: 2, average: 100 },
      mayNeedHelp: false,
    });
    expect(progress.students.filter((student) => student.progress.done === 0)).toHaveLength(2);
    // Practice only: nothing reaches the gradebook.
    expect(await world.assignments.listByClass(s.actor.schoolId, s.cls.id)).toEqual([]);
  });

  it('marks a student who may need help from their questions so far', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const check = { prompt: 'Which?', options: ['A', 'B'], answer: 1, picture: null };
    const first = await ready(world, s, 0, { checks: [check] });
    valueOf(await share(world, s));
    valueOf(
      await new FinishCourseLesson(world).execute({
        token: s.ana,
        courseId: s.ref.courseId,
        lessonId: first.lessonId,
        answers: [0],
      }),
    );
    const { students } = valueOf(await new GetCourseProgress(world).execute(s.ref));
    expect(students.filter((row) => row.mayNeedHelp).map((row) => row.firstName)).toEqual(['Ana']);
  });

  it('opens only materials this student can really open, and slides without answers', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const { schoolId } = s.actor;
    const own = { schoolId, teacherId: s.actor.id };
    const other = valueOf(
      await new CreateClass(world).execute({ actor: s.actor, details: { name: 'Other class' } }),
    );
    const deck = 'deck' as PresentationId;
    await world.presentations.save(
      aPresentation({
        ...own,
        id: deck,
        slides: aPresentation().slides.map((slide) => ({
          ...slide,
          activity: { kind: 'quick_check', prompt: 'Which?', options: ['a', 'b'], answer: 1 },
        })),
      }),
    );
    const questions = anAssignment().questions;
    const test = (id: string, classId: ClassId) =>
      world.assignments.save(
        anAssignment({ schoolId, classId, id: id as AssignmentId, title: id, questions }),
      );
    await test('ours', s.cls.id);
    await test('theirs', other.id);
    await world.games.save(aGame({ ...own, id: 'game' as GameId, classId: s.cls.id }));
    const items: LessonContent['items'] = [
      { kind: 'presentation', id: deck },
      { kind: 'presentation', id: 'a colleague’s' as PresentationId },
      { kind: 'assignment', id: 'ours' as AssignmentId },
      { kind: 'assignment', id: 'theirs' as AssignmentId },
      { kind: 'game', id: 'game' as GameId },
    ];
    const ref = await ready(world, s, 0, { items });
    // What is not the teacher's is left out when they save.
    expect((await s.lesson(0)).items).toHaveLength(4);
    valueOf(await share(world, s));
    expect(valueOf(await new GetCourse(world).execute(s.ref)).checks.partlyHidden).toEqual([
      'theirs',
    ]);
    const key = { token: s.ana, courseId: s.ref.courseId, lessonId: ref.lessonId };
    const view = valueOf(await new OpenStudentCourseLesson(world).execute(key));
    expect(view.items.map((item) => item.kind)).toEqual(
      questions.length > 0 ? ['presentation', 'assignment', 'game'] : ['presentation', 'game'],
    );
    const slides = valueOf(
      await new OpenStudentCourseSlides(world).execute({ ...key, presentationId: deck }),
    );
    expect(slides.slides[0]?.activity).toEqual({
      kind: 'poll',
      prompt: 'Which?',
      options: ['a', 'b'],
    });
    expect(
      await new OpenStudentCourseSlides(world).execute({
        ...key,
        presentationId: 'other' as PresentationId,
      }),
    ).toEqual(notFound);
  });

  it('shows a lesson’s picture to its students only', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const { fileId } = valueOf(
      await new UploadCoursePicture(world).execute({ actor: s.actor, bytes: picture }),
    );
    const image = {
      id: 'x',
      figure: { kind: 'image' as const, fileId, madeBy: 'teacher' as const },
      alt: 'A pizza',
      caption: null,
      credit: null,
    };
    const ref = await ready(world, s, 0, { parts: [{ id: 'p', kind: 'picture', picture: image }] });
    const get = (token: string, file = fileId) =>
      new GetStudentCoursePicture(world).execute({ token, courseId: s.ref.courseId, fileId: file });
    expect(await get(s.ana)).toEqual(notFound);
    valueOf(await share(world, s));
    expect((await get(s.ana)).ok).toBe(true);
    expect(await get(s.ana, 'another')).toEqual(notFound);
    expect(await get('wrong')).toEqual(notFound);
    valueOf(await new SetCourseLessonReady(world).execute({ ...ref, ready: false }));
    expect(await get(s.ana)).toEqual(notFound);
  });
});

describe('Courses: copies and deletion', () => {
  it('copies a course with its own pictures and nobody’s progress', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const lessonRef = { ...s.ref, lessonId: (await s.lesson(0)).id };
    valueOf(await new RequestCourseLesson(world).execute(lessonRef));
    await runJobs(world);
    const copy = valueOf(await new CopyCourse(world).execute({ ...s.ref, title: 'Next year' }));
    expect(copy).toMatchObject({ title: 'Next year', classIds: [] });
    valueOf(await new DeleteCourse(world).execute(s.ref));
    const [lesson] = lessonsOf(copy);
    const file = lesson?.parts.flatMap((part) =>
      part.kind === 'picture' && part.picture.figure.kind === 'image'
        ? [part.picture.figure.fileId]
        : [],
    )[0];
    expect(file).toBeDefined();
    expect(
      (await new GetCoursePicture(world).execute({ actor: s.actor, fileId: file ?? '' })).ok,
    ).toBe(true);
    expect((await new ListCourses(world).execute({ actor: s.actor })).map((c) => c.id)).toEqual([
      copy.id,
    ]);
  });

  it('refuses a file that is not a picture', async () => {
    const world = makeWorld();
    const { actor } = await gradedClass(world);
    const upload = (bytes: Uint8Array) => new UploadCoursePicture(world).execute({ actor, bytes });
    expect(await upload(new Uint8Array([1, 2, 3]))).toMatchObject({
      error: { field: 'picture', code: 'invalid_format' },
    });
    expect(await upload(new Uint8Array(3 * 1024 * 1024))).toMatchObject({
      error: { code: 'too_large' },
    });
    expect(await new GetCoursePicture(world).execute({ actor, fileId: '../x' })).toEqual(notFound);
  });
});

describe('Courses: who may open them', () => {
  it('keeps a course from colleagues, admins, other schools and other classes', async () => {
    const world = makeWorld();
    const s = await outlined(world);
    const ref = await ready(world, s, 0);
    valueOf(await share(world, s));
    const stranger = await gradedClass(world, 'eva@other.edu');
    const issued = valueOf(
      await new IssueLinks(world).execute({ actor: stranger.actor, classId: stranger.cls.id }),
    );
    const { courseId, lessonId } = ref;
    for (const actor of [
      colleagueOf(s.actor),
      colleagueOf(s.actor, 'school_admin'),
      stranger.actor,
    ]) {
      const course = { actor, courseId };
      const lesson = { ...course, lessonId };
      const refused = await Promise.all([
        new GetCourse(world).execute(course),
        new GetCourseProgress(world).execute(course),
        new UpdateCourseDetails(world).execute({
          ...course,
          title: 'x',
          description: null,
          inOrder: false,
        }),
        new ChangeCourseOutline(world).execute({
          ...course,
          change: { kind: 'add_unit', title: 'x' },
        }),
        new ShareCourse(world).execute({ ...course, classIds: [] }),
        new CopyCourse(world).execute({ ...course, title: 'x' }),
        new DeleteCourse(world).execute(course),
        new GetCourseLesson(world).execute(lesson),
        new UpdateCourseLesson(world).execute({ ...lesson, content: await s.lesson(0) }),
        new SetCourseLessonReady(world).execute({ ...lesson, ready: false }),
        new AddCourseSource(world).execute({ ...lesson, title: 'x', url: null }),
        new RemoveCourseSource(world).execute({
          ...lesson,
          source: { from: 'own', title: 'x', url: null },
        }),
        new RequestCourseLesson(world).execute(lesson),
        new RequestCoursePicture(world).execute({ ...lesson, pictureId: 'x', scene: 'x' }),
        new RequestCourseSources(world).execute(lesson),
      ]);
      for (const result of refused) expect(result).toEqual(notFound);
    }
    const token = issued[0]?.token ?? '';
    const key = { token, courseId };
    expect(valueOf(await new ListStudentCourses(world).execute({ token }))).toEqual([]);
    expect(await new OpenStudentCourse(world).execute(key)).toEqual(notFound);
    expect(await new OpenStudentCourseLesson(world).execute({ ...key, lessonId })).toEqual(
      notFound,
    );
    expect(await new FinishCourseLesson(world).execute({ ...key, lessonId, answers: [] })).toEqual(
      notFound,
    );
    expect((await s.course()).title).toBe('Fractions');
  });
});
