import {
  hasContent,
  workNow,
  type AssistantSubject,
  type CourseLesson,
  type GradeLevel,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

export type LessonState = 'empty' | 'check' | 'ready' | 'writing' | 'failed';

/** Where a lesson is, as its chip on the course's page says it. */
export function lessonState(lesson: CourseLesson, now: Date): LessonState {
  const writing = workNow(lesson.writing, lesson.writingSince, now);
  if (writing !== 'none') return writing === 'working' ? 'writing' : 'failed';
  if (lesson.ready) return 'ready';
  return hasContent(lesson) ? 'check' : 'empty';
}

/** "Math · Grade 3", with kindergarten by its name. */
export function subjectAndGrade(
  locale: Locale,
  { subject, grade }: { readonly subject: AssistantSubject; readonly grade: GradeLevel },
): string {
  const t = createTranslator(locale);
  const name = t(`assistant.subject_${subject}`);
  return grade === 'K'
    ? `${name} · ${t('drafts.grade_K')}`
    : t('courses.subjectGrade', { subject: name, grade });
}
