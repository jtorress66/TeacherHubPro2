import {
  courseFromOutline,
  coursePictureKey,
  createCourseRequest,
  draftFrom,
  err,
  findLesson,
  invalid,
  lessonsOf,
  lessonWords,
  maxSceneLength,
  ok,
  pictureFilesIn,
  picturesMonthlyAllowance,
  removeUnknownCodes,
  requiredText,
  sourceCacheKey,
  sourcesMonthlyAllowance,
  withPictures,
  workNow,
  writeLesson,
  type Course,
  type CourseId,
  type CourseLesson,
  type CourseLessonId,
  type CourseOutlineRequest,
  type CourseRequestInput,
  type Job,
  type JobFailure,
  type LessonDraft,
  type Result,
  type SchoolId,
  type User,
} from '@thp/domain';
import type {
  Clock,
  CourseAiLedger,
  CourseLessonWriter,
  CourseOutlineWriter,
  FileStore,
  GenerationSourcesRepository,
  IdGenerator,
  JobQueue,
  PictureCleaner,
  PictureMaker,
  SampleSchoolRepository,
  SchoolRepository,
  SourceCache,
  SourceFinder,
  SubscriptionRepository,
} from '@thp/ports';
import { checkAiAccess } from '../accounts/ai-access.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { schoolBook, type SchoolBookDeps } from '../standards/school-book.ts';
import { startOfMonth } from './course-ai-limits.ts';
import { deletePictureFiles } from './course-pictures.ts';
import { findCourseLesson, type CourseDeps, type CourseLessonRef } from './courses.ts';

// The AI's part in courses, each a background job: suggesting an outline, writing one lesson with
// its pictures, drawing one illustration again, and finding sources. The AI is sent the course and
// the lesson only: never a class or a student. What it writes waits for the teacher.

export const courseOutlineJobKind = 'course.outline';
export const courseLessonJobKind = 'course.lesson';
export const coursePictureJobKind = 'course.picture';
export const courseSourcesJobKind = 'course.sources';

/** Sources found for a topic are shared for this long. */
const cacheDays = 180;
const dayMs = 24 * 60 * 60 * 1000;

interface AiAccessDeps {
  readonly subscriptions: SubscriptionRepository;
  readonly schools: SchoolRepository;
  readonly sampleSchools: SampleSchoolRepository;
  readonly clock: Clock;
}

type Handled<T> = Promise<Result<T, { readonly code: JobFailure }>>;

/** Asks the AI to suggest a course's units and lessons. */
export class RequestCourseOutline {
  constructor(private readonly deps: SchoolBookDeps & AiAccessDeps & { readonly jobs: JobQueue }) {}

  async execute(
    input: CourseRequestInput & { readonly actor: User },
  ): Promise<Result<Job, UseCaseError>> {
    const { actor } = input;
    const request = createCourseRequest(input, await schoolBook(this.deps, actor.schoolId));
    if (!request.ok) return request;
    const access = await checkAiAccess(this.deps, actor);
    if (!access.ok) return access;
    return ok(
      await this.deps.jobs.enqueue({
        schoolId: actor.schoolId,
        ownerId: actor.id,
        kind: courseOutlineJobKind,
        payload: { request: request.value },
      }),
    );
  }
}

/** Saves the suggested outline as a new course only its teacher sees. */
export class CourseOutlineHandler implements JobHandler {
  readonly kind = courseOutlineJobKind;

  constructor(
    private readonly deps: CourseDeps &
      SchoolBookDeps & {
        readonly courseOutlineWriter: CourseOutlineWriter;
        readonly ids: IdGenerator;
        readonly clock: Clock;
      },
  ) {}

  async handle(job: Job): Handled<{ readonly courseId: CourseId }> {
    const { request } = job.payload as { readonly request: CourseOutlineRequest };
    const book = await schoolBook(this.deps, job.schoolId);
    const outline = await this.deps.courseOutlineWriter.write({ ...request, book });
    if (!outline.ok) return outline;
    const course = courseFromOutline(request, outline.value, {
      id: this.deps.ids.next() as CourseId,
      schoolId: job.schoolId,
      teacherId: job.ownerId,
      now: this.deps.clock.now(),
      nextId: () => this.deps.ids.next(),
    });
    await this.deps.courses.save(course);
    return ok({ courseId: course.id });
  }
}

interface LessonPayload {
  readonly courseId: CourseId;
  readonly lessonId: CourseLessonId;
}

/**
 * Asks the AI to write a lesson, in place of what it has. Only one writing at a time: asking
 * again while it runs changes nothing.
 */
export class RequestCourseLesson {
  constructor(private readonly deps: CourseDeps & AiAccessDeps & { readonly jobs: JobQueue }) {}

  async execute(input: CourseLessonRef): Promise<Result<'started' | 'running', UseCaseError>> {
    const found = await findCourseLesson(this.deps, input);
    if (!found.ok) return found;
    const { course, lesson } = found.value;
    const now = this.deps.clock.now();
    if (workNow(lesson.writing, lesson.writingSince, now) === 'working') return ok('running');
    const access = await checkAiAccess(this.deps, input.actor);
    if (!access.ok) return access;
    // Marked before the job is queued, so a quick worker's finished lesson is never marked again.
    await this.deps.courses.saveLesson(course.schoolId, course.id, {
      ...lesson,
      writing: 'working',
      writingSince: now,
    });
    const payload: LessonPayload = { courseId: course.id, lessonId: lesson.id };
    await this.deps.jobs.enqueue({
      schoolId: course.schoolId,
      ownerId: input.actor.id,
      kind: courseLessonJobKind,
      payload,
    });
    return ok('started');
  }
}

interface PictureDeps {
  readonly pictureMaker: PictureMaker;
  readonly pictureCleaner: PictureCleaner;
  readonly courseAi: CourseAiLedger;
  readonly files: FileStore;
  readonly ids: IdGenerator;
  readonly clock: Clock;
}

type Owner = Pick<Course, 'schoolId' | 'teacherId'>;

const pictureUse = (deps: Pick<PictureDeps, 'clock'>, owner: Owner, id: string) => ({
  id,
  ...owner,
  kind: 'picture' as const,
  at: deps.clock.now(),
  since: startOfMonth(deps.clock.now()),
  max: picturesMonthlyAllowance,
});

/** Draws and stores one illustration; null when it could not be drawn or kept. */
async function drawnFile(
  deps: PictureDeps,
  { schoolId, teacherId }: Owner,
  scene: string,
): Promise<string | null> {
  const drawn = await deps.pictureMaker.draw({ scene });
  if (!drawn.ok) return null;
  const { bytes, contentType } = drawn.value;
  const cleaned = await deps.pictureCleaner.clean(bytes, contentType);
  const fileId = deps.ids.next();
  const stored = await deps.files.put(coursePictureKey(schoolId, teacherId, fileId), {
    bytes: cleaned.ok ? cleaned.value : bytes,
    contentType,
  });
  return stored.ok ? fileId : null;
}

/** An illustration within the teacher's month; null leaves the picture still to be made. */
async function illustration(
  deps: PictureDeps,
  owner: Owner,
  scene: string,
): Promise<string | null> {
  const useId = deps.ids.next();
  if (!(await deps.courseAi.reserve(pictureUse(deps, owner, useId)))) return null;
  const fileId = await drawnFile(deps, owner, scene);
  if (fileId === null) await deps.courseAi.release(useId);
  return fileId;
}

/**
 * Writes the lesson and its pictures. Diagrams come ready; an illustration is drawn while the
 * teacher has some left this month, and otherwise waits as a picture to be made. The lesson then
 * waits for the teacher: students stop seeing it until they say it is ready.
 */
export class CourseLessonHandler implements JobHandler {
  readonly kind = courseLessonJobKind;

  constructor(
    private readonly deps: CourseDeps &
      SchoolBookDeps &
      PictureDeps & { readonly courseLessonWriter: CourseLessonWriter },
  ) {}

  async handle(job: Job): Handled<LessonPayload> {
    const payload = job.payload as LessonPayload;
    try {
      const written = await this.write(job.schoolId, payload);
      if (!written.ok) await this.giveUp(job.schoolId, payload);
      return written;
    } catch {
      await this.giveUp(job.schoolId, payload);
      return err({ code: 'failed' });
    }
  }

  private async find(schoolId: SchoolId, { courseId, lessonId }: LessonPayload) {
    const course = await this.deps.courses.findById(schoolId, courseId);
    const lesson = course === null ? null : findLesson(course, lessonId);
    return course === null || lesson === null ? null : { course, lesson };
  }

  private async giveUp(schoolId: SchoolId, payload: LessonPayload): Promise<void> {
    const found = await this.find(schoolId, payload);
    if (found?.lesson.writing !== 'working') return;
    await this.deps.courses.saveLesson(schoolId, payload.courseId, {
      ...found.lesson,
      writing: 'failed',
      writingSince: null,
    });
  }

  private async write(schoolId: SchoolId, payload: LessonPayload): Handled<LessonPayload> {
    const asked = await this.find(schoolId, payload);
    if (asked === null) return err({ code: 'failed' });
    const { course, lesson } = asked;
    const book = await schoolBook(this.deps, schoolId);
    const all = lessonsOf(course);
    const writing = await this.deps.courseLessonWriter.write({
      courseTitle: course.title,
      unitTitle: course.units.find((unit) => unit.lessons.includes(lesson))?.title ?? '',
      subject: course.subject,
      grade: course.grade,
      language: course.language,
      title: lesson.title,
      objective: lesson.objective,
      minutes: lesson.minutes,
      standards: lesson.standards.map((code) => ({
        code,
        description: book.describe(code).description,
      })),
      before: all.slice(0, all.indexOf(lesson)).map(({ title }) => title),
    });
    if (!writing.ok) return writing;
    const draft = draftFrom(writing.value, () => this.deps.ids.next());
    const clean: LessonDraft = {
      ...draft,
      parts: draft.parts.map((part) =>
        part.kind === 'text'
          ? { ...part, text: removeUnknownCodes(part.text, course.standardsList, book) }
          : part,
      ),
    };
    const pictured = await this.illustrated(course, clean);
    // Read again: the teacher may have changed the goal or the sources meanwhile.
    const now = await this.find(schoolId, payload);
    const written = now === null ? null : writeLesson(now.lesson, pictured);
    if (now === null || written?.ok !== true) {
      await deletePictureFiles(this.deps.files, course, pictureFilesIn(pictured));
      return err({ code: now === null ? 'failed' : 'invalid_output' });
    }
    await this.deps.courses.saveLesson(schoolId, course.id, written.value);
    await deletePictureFiles(this.deps.files, course, pictureFilesIn(now.lesson));
    return ok(payload);
  }

  private async illustrated(owner: Owner, draft: LessonDraft): Promise<LessonDraft> {
    const files = new Map<string, string>();
    for (const part of draft.parts) {
      if (part.kind !== 'picture' || part.picture.figure.kind !== 'wanted') continue;
      const fileId = await illustration(this.deps, ownerOf(owner), part.picture.figure.scene);
      if (fileId !== null) files.set(part.picture.id, fileId);
    }
    return withPictures(draft, (picture) => {
      const fileId = files.get(picture.id);
      return fileId === undefined
        ? picture
        : { ...picture, figure: { kind: 'image', fileId, madeBy: 'ai' } };
    });
  }
}

const ownerOf = ({ schoolId, teacherId }: Owner): Owner => ({ schoolId, teacherId });

interface PicturePayload extends LessonPayload {
  readonly pictureId: string;
  readonly scene: string;
  readonly useId: string;
}

/** Asks the AI to draw one illustration from the teacher's words, within their month. */
export class RequestCoursePicture {
  constructor(
    private readonly deps: CourseDeps &
      AiAccessDeps & {
        readonly courseAi: CourseAiLedger;
        readonly ids: IdGenerator;
        readonly jobs: JobQueue;
      },
  ) {}

  async execute(
    input: CourseLessonRef & { readonly pictureId: string; readonly scene: string },
  ): Promise<Result<Job, UseCaseError>> {
    const found = await findCourseLesson(this.deps, input);
    if (!found.ok) return found;
    const scene = requiredText('scene', input.scene, maxSceneLength);
    if (!scene.ok) return scene;
    const { course, lesson } = found.value;
    const useId = this.deps.ids.next();
    if (!(await this.deps.courseAi.reserve(pictureUse(this.deps, ownerOf(course), useId)))) {
      return fail('pictures_limit');
    }
    const access = await checkAiAccess(this.deps, input.actor);
    if (!access.ok) {
      await this.deps.courseAi.release(useId);
      return access;
    }
    const payload: PicturePayload = {
      courseId: course.id,
      lessonId: lesson.id,
      pictureId: input.pictureId,
      scene: scene.value,
      useId,
    };
    return ok(
      await this.deps.jobs.enqueue({
        schoolId: course.schoolId,
        ownerId: input.actor.id,
        kind: coursePictureJobKind,
        payload,
      }),
    );
  }
}

/**
 * Draws the illustration and hands its file to the teacher's open page. A lesson still being
 * checked gets it at once too, so closing the page loses nothing; one that students already see
 * only changes when the teacher saves it.
 */
export class CoursePictureHandler implements JobHandler {
  readonly kind = coursePictureJobKind;

  constructor(private readonly deps: CourseDeps & PictureDeps) {}

  async handle(job: Job): Handled<{ readonly fileId: string }> {
    const { courseId, lessonId, pictureId, scene, useId } = job.payload as PicturePayload;
    const owner: Owner = { schoolId: job.schoolId, teacherId: job.ownerId };
    const fileId = await drawnFile(this.deps, owner, scene);
    if (fileId === null) {
      await this.deps.courseAi.release(useId);
      return err({ code: 'invalid_output' });
    }
    const course = await this.deps.courses.findById(job.schoolId, courseId);
    const lesson = course === null ? null : findLesson(course, lessonId);
    if (lesson !== null && !lesson.ready && lesson.writing !== 'working') {
      const changed: CourseLesson = withPictures(lesson, (picture) =>
        picture.id === pictureId
          ? { ...picture, figure: { kind: 'image', fileId, madeBy: 'ai' } }
          : picture,
      );
      await this.deps.courses.saveLesson(job.schoolId, courseId, changed);
      const kept = new Set(pictureFilesIn(changed));
      const replaced = pictureFilesIn(lesson).filter((file) => !kept.has(file));
      await deletePictureFiles(this.deps.files, owner, replaced);
    }
    return ok({ fileId });
  }
}

interface SourcesPayload extends LessonPayload {
  readonly useId: string;
}

const cacheKeyOf = (course: Course, lesson: CourseLesson) =>
  sourceCacheKey({
    topic: `${course.title}: ${lesson.title}`,
    type: 'course_lesson',
    subject: course.subject,
    grade: course.grade,
    language: course.language,
  });

/**
 * "Find sources" for a lesson: at once and free when found before for the same topic, otherwise a
 * search on trusted sites within the teacher's monthly allowance.
 */
export class RequestCourseSources {
  constructor(
    private readonly deps: CourseDeps &
      AiAccessDeps & {
        readonly sourceStore: GenerationSourcesRepository & SourceCache;
        readonly courseAi: CourseAiLedger;
        readonly ids: IdGenerator;
        readonly jobs: JobQueue;
      },
  ) {}

  async execute(
    input: CourseLessonRef,
  ): Promise<Result<'found' | 'started' | 'running', UseCaseError>> {
    const { deps } = this;
    const found = await findCourseLesson(deps, input);
    if (!found.ok) return found;
    const { course, lesson } = found.value;
    const now = deps.clock.now();
    if (workNow(lesson.sources.search, lesson.sources.searchedAt, now) === 'working') {
      return ok('running');
    }
    if (lessonWords(lesson) === '') return invalid('sources', 'required');
    const save = (sources: Partial<CourseLesson['sources']>) =>
      deps.courses.saveLesson(course.schoolId, course.id, {
        ...lesson,
        sources: { ...lesson.sources, ...sources },
      });
    const shared = await deps.sourceStore.get(
      cacheKeyOf(course, lesson),
      new Date(now.getTime() - cacheDays * dayMs),
    );
    // Asking again with sources already there means the teacher wants a new search.
    if (shared !== null && shared.length > 0 && lesson.sources.found.length === 0) {
      await save({ search: 'none', searchedAt: now, found: shared, unconfirmed: [] });
      return ok('found');
    }
    const useId = deps.ids.next();
    const since = startOfMonth(now);
    const elsewhere = await deps.sourceStore.countFreshSince(input.actor.id, since);
    const reserved = await deps.courseAi.reserve({
      id: useId,
      ...ownerOf(course),
      kind: 'sources',
      at: now,
      since,
      max: sourcesMonthlyAllowance - elsewhere,
    });
    if (!reserved) return fail('sources_limit');
    const access = await checkAiAccess(deps, input.actor);
    if (!access.ok) {
      await deps.courseAi.release(useId);
      return access;
    }
    await save({ search: 'working', searchedAt: now });
    const payload: SourcesPayload = { courseId: course.id, lessonId: lesson.id, useId };
    await deps.jobs.enqueue({
      schoolId: course.schoolId,
      ownerId: input.actor.id,
      kind: courseSourcesJobKind,
      payload,
    });
    return ok('started');
  }
}

/** Searches trusted sites for the lesson's facts, and shares what it finds for the topic. */
export class CourseSourcesHandler implements JobHandler {
  readonly kind = courseSourcesJobKind;

  constructor(
    private readonly deps: CourseDeps & {
      readonly sourceStore: SourceCache;
      readonly sourceFinder: SourceFinder;
      readonly courseAi: CourseAiLedger;
      readonly clock: Clock;
    },
  ) {}

  async handle(job: Job): Handled<LessonPayload> {
    const { courseId, lessonId, useId } = job.payload as SourcesPayload;
    const { courses } = this.deps;
    const find = async () => {
      const course = await courses.findById(job.schoolId, courseId);
      const lesson = course === null ? null : findLesson(course, lessonId);
      return course === null || lesson === null ? null : { course, lesson };
    };
    const asked = await find();
    if (asked === null) return err({ code: 'failed' });
    const { course, lesson } = asked;
    const checked = await this.deps.sourceFinder.find({
      topic: `${lesson.title} (${course.title})`,
      subject: course.subject,
      grade: course.grade,
      language: course.language,
      content: lessonWords(lesson),
    });
    const now = await find();
    if (now === null) return err({ code: 'failed' });
    const save = (sources: Partial<CourseLesson['sources']>) =>
      courses.saveLesson(job.schoolId, courseId, {
        ...now.lesson,
        sources: { ...now.lesson.sources, ...sources },
      });
    if (!checked.ok) {
      await this.deps.courseAi.release(useId);
      await save({ search: 'failed' });
      return checked;
    }
    const { sources, unconfirmed } = checked.value;
    // A search that found no trusted page keeps what the lesson had.
    await save({
      search: sources.length === 0 ? 'failed' : 'none',
      searchedAt: this.deps.clock.now(),
      unconfirmed,
      ...(sources.length === 0 ? {} : { found: sources }),
    });
    if (sources.length > 0) {
      await this.deps.sourceStore.put(cacheKeyOf(course, lesson), sources, this.deps.clock.now());
    }
    return ok({ courseId, lessonId });
  }
}
