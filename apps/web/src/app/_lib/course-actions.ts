'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { ClassId, CourseId, CourseLessonId, JobId } from '@thp/domain';
import type { FinishedLesson } from '@thp/application';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import {
  lessonErrorPlace,
  parseCourseRequest,
  parseLessonContent,
  parseOutlineChange,
  type LessonErrorPlace,
} from '../../server/course-forms.ts';
import { messageFor, rejectedForm } from '../../server/error-messages.ts';
import type { SubmittedValues } from '../../server/form-values.ts';
import { requireUser } from './auth.ts';

export interface CourseFormState {
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  readonly saved?: boolean;
  /** Changes with each save, so a form starts again empty. */
  readonly version?: number;
}

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value.trim() : '';
};

const coursesPath = (locale: Locale) => `/${locale}/app/courses`;
const coursePath = (locale: Locale, courseId: string) => `${coursesPath(locale)}/${courseId}`;
const lessonPath = (locale: Locale, courseId: string, lessonId: string) =>
  `${coursePath(locale, courseId)}/lessons/${lessonId}`;

/** The course a form is about, for the signed-in teacher. */
async function courseRef(data: FormData) {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const courseId = text(data, 'courseId') as CourseId;
  return { locale, ref: { actor: user, courseId }, page: coursePath(locale, courseId) };
}

async function lessonRef(data: FormData) {
  const { locale, ref } = await courseRef(data);
  const lessonId = text(data, 'lessonId') as CourseLessonId;
  return { locale, ref: { ...ref, lessonId }, page: lessonPath(locale, ref.courseId, lessonId) };
}

/** Starts a course: the AI suggests the outline, or the teacher writes their own. */
export async function startCourseAction(
  _state: CourseFormState,
  data: FormData,
): Promise<CourseFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const input = { actor: user, ...parseCourseRequest(data) };
  if (text(data, 'how') === 'own') {
    const t = createTranslator(isLocale(input.language) ? input.language : locale);
    const created = await app.createCourse.execute({
      ...input,
      unitName: (n) => t('courses.unitName', { n }),
    });
    if (!created.ok) return rejectedForm(created.error, locale, data);
    revalidatePath(coursesPath(locale));
    redirect(coursePath(locale, created.value.id));
  }
  const job = await app.requestCourseOutline.execute(input);
  if (!job.ok) return rejectedForm(job.error, locale, data);
  redirect(`${coursesPath(locale)}/jobs/${job.value.id}`);
}

export async function saveCourseDetailsAction(
  state: CourseFormState,
  data: FormData,
): Promise<CourseFormState> {
  const { locale, ref, page } = await courseRef(data);
  const saved = await getAppContainer().updateCourseDetails.execute({
    ...ref,
    title: text(data, 'title'),
    description: text(data, 'description'),
    inOrder: data.get('inOrder') === 'on',
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  revalidatePath(page);
  return { saved: true, version: (state.version ?? 0) + 1 };
}

/** Adds or renames a unit or a lesson: a short form that can be refused. */
export async function editOutlineAction(
  state: CourseFormState,
  data: FormData,
): Promise<CourseFormState> {
  const { locale, ref, page } = await courseRef(data);
  const change = parseOutlineChange(data);
  if (change === null) return {};
  const changed = await getAppContainer().changeCourseOutline.execute({ ...ref, change });
  if (!changed.ok) {
    return {
      ...rejectedForm(changed.error, locale, data),
      errors: { title: messageFor(changed.error, locale) },
    };
  }
  revalidatePath(page);
  return { saved: true, version: (state.version ?? 0) + 1 };
}

/** Moves or deletes a unit or a lesson: one press. */
export async function moveInOutlineAction(data: FormData): Promise<void> {
  const { ref, page } = await courseRef(data);
  const change = parseOutlineChange(data);
  if (change !== null) await getAppContainer().changeCourseOutline.execute({ ...ref, change });
  revalidatePath(page);
}

export async function shareCourseAction(
  state: CourseFormState,
  data: FormData,
): Promise<CourseFormState> {
  const { locale, ref, page } = await courseRef(data);
  const classIds = data
    .getAll('classIds')
    .filter((value): value is string => typeof value === 'string') as ClassId[];
  const shared = await getAppContainer().shareCourse.execute({ ...ref, classIds });
  if (!shared.ok) {
    const needsReady = 'field' in shared.error && shared.error.code === 'required';
    return {
      ...rejectedForm(shared.error, locale, data),
      errors: {
        form: needsReady
          ? createTranslator(locale)('courses.shareNeedsReady')
          : messageFor(shared.error, locale),
      },
    };
  }
  revalidatePath(page);
  return { saved: true, version: (state.version ?? 0) + 1 };
}

export async function copyCourseAction(data: FormData): Promise<void> {
  const { locale, ref, page } = await courseRef(data);
  const copy = await getAppContainer().copyCourse.execute({ ...ref, title: text(data, 'title') });
  revalidatePath(coursesPath(locale));
  redirect(copy.ok ? coursePath(locale, copy.value.id) : page);
}

export async function deleteCourseAction(data: FormData): Promise<void> {
  const { locale, ref } = await courseRef(data);
  await getAppContainer().deleteCourse.execute(ref);
  revalidatePath(coursesPath(locale));
  redirect(coursesPath(locale));
}

/** "Write with AI": the lesson's page then waits for it. */
export async function writeLessonAction(
  _state: CourseFormState,
  data: FormData,
): Promise<CourseFormState> {
  const { locale, ref, page } = await lessonRef(data);
  const asked = await getAppContainer().requestCourseLesson.execute(ref);
  if (!asked.ok) return { errors: { form: messageFor(asked.error, locale) } };
  revalidatePath(coursePath(locale, ref.courseId));
  revalidatePath(page);
  redirect(page);
}

export interface LessonSaveState {
  readonly saved?: 'ready' | 'draft';
  readonly error?: { readonly place: LessonErrorPlace; readonly message: string };
}

/**
 * Saves a lesson as edited. `ready` true says it is ready for students, false takes it back, and
 * null leaves it as it was.
 */
export async function saveLessonAction(
  locale: Locale,
  courseId: string,
  lessonId: string,
  input: unknown,
  ready: boolean | null,
): Promise<LessonSaveState> {
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const ref = {
    actor: user,
    courseId: courseId as CourseId,
    lessonId: lessonId as CourseLessonId,
  };
  const t = createTranslator(locale);
  const refused = (error: Parameters<typeof messageFor>[0]): LessonSaveState => {
    const place = lessonErrorPlace('field' in error ? error.field : 'form');
    const isDiagram = 'field' in error && error.field.endsWith('.diagram');
    return {
      error: { place, message: isDiagram ? t('courses.diagramBroken') : messageFor(error, locale) },
    };
  };
  const content = parseLessonContent(input);
  if (content === null) return refused({ field: 'form', code: 'invalid_format' });
  const saved = await app.updateCourseLesson.execute({ ...ref, content });
  if (!saved.ok) return refused(saved.error);
  revalidatePath(coursePath(locale, courseId));
  revalidatePath(lessonPath(locale, courseId, lessonId));
  if (ready === null) return { saved: saved.value.ready ? 'ready' : 'draft' };
  const marked = await app.setCourseLessonReady.execute({ ...ref, ready });
  if (!marked.ok) {
    const empty = 'field' in marked.error && marked.error.code === 'required';
    return empty
      ? { error: { place: { kind: 'field', field: 'form' }, message: t('courses.needContent') } }
      : refused(marked.error);
  }
  return { saved: ready ? 'ready' : 'draft' };
}

export type PictureRequest = { readonly jobId: string } | { readonly error: string };

/** "Make this picture": one AI illustration from the teacher's words. */
export async function makePictureAction(
  locale: Locale,
  courseId: string,
  lessonId: string,
  pictureId: string,
  scene: string,
): Promise<PictureRequest> {
  const { user } = await requireUser(locale);
  const job = await getAppContainer().requestCoursePicture.execute({
    actor: user,
    courseId: courseId as CourseId,
    lessonId: lessonId as CourseLessonId,
    pictureId,
    scene,
  });
  return job.ok ? { jobId: job.value.id } : { error: messageFor(job.error, locale) };
}

export type PictureProgress =
  { readonly status: 'working' | 'failed' } | { readonly status: 'done'; readonly fileId: string };

/** How the illustration is coming along; its file once it is made. */
export async function pictureProgressAction(
  locale: Locale,
  jobId: string,
): Promise<PictureProgress> {
  const { user } = await requireUser(locale);
  const job = await getAppContainer().getJob.execute({ actor: user, jobId: jobId as JobId });
  if (!job.ok || job.value.status === 'failed') return { status: 'failed' };
  if (job.value.status !== 'completed') return { status: 'working' };
  const fileId = (job.value.result as { fileId?: unknown } | null)?.fileId;
  return typeof fileId === 'string' ? { status: 'done', fileId } : { status: 'failed' };
}

/** "Find sources": at once when found before for the topic, or within a minute. */
export async function findSourcesAction(
  _state: CourseFormState,
  data: FormData,
): Promise<CourseFormState> {
  const { locale, ref, page } = await lessonRef(data);
  const asked = await getAppContainer().requestCourseSources.execute(ref);
  if (!asked.ok) {
    const needsText = 'field' in asked.error && asked.error.code === 'required';
    return {
      errors: {
        form: needsText
          ? createTranslator(locale)('courses.findNeedsText')
          : messageFor(asked.error, locale),
      },
    };
  }
  revalidatePath(page);
  return {};
}

export async function addSourceAction(
  state: CourseFormState,
  data: FormData,
): Promise<CourseFormState> {
  const { locale, ref, page } = await lessonRef(data);
  const added = await getAppContainer().addCourseSource.execute({
    ...ref,
    title: text(data, 'sourceTitle'),
    url: text(data, 'sourceUrl'),
  });
  if (!added.ok) return rejectedForm(added.error, locale, data);
  revalidatePath(page);
  return { saved: true, version: (state.version ?? 0) + 1 };
}

export async function removeSourceAction(data: FormData): Promise<void> {
  const { ref, page } = await lessonRef(data);
  await getAppContainer().removeCourseSource.execute({
    ...ref,
    source: {
      from: text(data, 'from') === 'own' ? 'own' : 'found',
      title: text(data, 'title'),
      url: text(data, 'url') || null,
    },
  });
  revalidatePath(page);
}

// Students: their link's token is the only key.

export type FinishReply =
  { readonly ok: true; readonly result: FinishedLesson } | { readonly ok: false };

const finishInput = z.object({
  courseId: z.string().min(1).max(200),
  lessonId: z.string().min(1).max(200),
  answers: z.array(z.number().int().nullable()).max(20),
});

export async function finishCourseLessonAction(
  token: string,
  input: z.input<typeof finishInput>,
): Promise<FinishReply> {
  const parsed = finishInput.safeParse(input);
  if (!parsed.success) return { ok: false };
  const result = await getAppContainer().finishCourseLesson.execute({
    token,
    courseId: parsed.data.courseId as CourseId,
    lessonId: parsed.data.lessonId as CourseLessonId,
    answers: parsed.data.answers,
  });
  return result.ok ? { ok: true, result: result.value } : { ok: false };
}
