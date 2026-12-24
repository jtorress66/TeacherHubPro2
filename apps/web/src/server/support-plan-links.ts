import {
  assistantSubjects,
  gradeLevels,
  maxInstructionsLength,
  maxShortTextLength,
  type AssistantSubject,
  type GradeLevel,
  type StandardInfo,
  type SupportMaterial,
  type SupportPlan,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { courseValue, gradeOf, isCourse, recheckQuestions, subjectOf } from './reteach-prefill.ts';

interface ClassInfo {
  readonly subject: string | null;
  readonly grade: string | null;
}

const cut = (text: string, length: number): string =>
  text.length <= length ? text : `${text.slice(0, length - 1).trimEnd()}…`;

/** The standard as a topic: its code and description, within a short text's length. */
function topicOf({ code, description }: StandardInfo): string {
  return cut(description === null ? code : `${code}: ${description}`, maxShortTextLength);
}

function classValues(cls: ClassInfo): Record<string, string> {
  const values: Record<string, string> = {};
  const subject = subjectOf(cls.subject);
  const grade = gradeOf(cls.grade);
  if (subject !== undefined) values.subject = subject;
  if (grade !== undefined) values.grade = grade;
  return values;
}

/**
 * A link that makes one of an approved plan's materials with a tool the teacher already has,
 * filled in from the plan: the assistant for a worksheet or quiz, the game maker for a game.
 * Only the standard and the plan's own words go in it; never a student. Nothing is made, and
 * nothing costs, until the teacher sends that form.
 */
export function materialHref(
  locale: Locale,
  plan: SupportPlan,
  cls: ClassInfo,
  material: SupportMaterial,
  standard: StandardInfo,
): string {
  const t = createTranslator(locale);
  const topic = topicOf(standard);
  if (material === 'game') {
    const search = new URLSearchParams({
      topic,
      ...classValues(cls),
      ...courseValue(standard.code),
    });
    return `/${locale}/app/games?${search.toString()}#ai-game`;
  }
  const group = t(`skills.group_${plan.level}`);
  const instructions =
    material === 'quiz'
      ? t('skills.planQuizInstructions', { group, check: plan.check })
      : t('skills.planWorksheetInstructions', { group, goal: plan.goal });
  const search = new URLSearchParams({
    type: material,
    topic,
    language: locale,
    followCurriculum: 'on',
    instructions: cut(instructions, maxInstructionsLength),
    ...(material === 'quiz' ? { questionCount: String(recheckQuestions) } : {}),
    ...classValues(cls),
    ...courseValue(standard.code),
  });
  return `/${locale}/app/assistant?${search.toString()}`;
}

export interface GameStart {
  readonly topic?: string;
  readonly subject?: AssistantSubject;
  readonly grade?: GradeLevel;
  readonly standardsCourse?: string;
}

/** The AI game form's starting topic, subject and grade from a link, keeping only valid ones. */
export function gameStart(
  search: Readonly<Record<string, string | string[] | undefined>>,
): GameStart {
  const one = (name: string) => {
    const value = search[name];
    return typeof value === 'string' ? value : undefined;
  };
  const topic = one('topic');
  const subject = one('subject');
  const grade = one('grade');
  const course = one('standardsCourse');
  return {
    ...(course !== undefined && isCourse(course) ? { standardsCourse: course } : {}),
    ...(topic !== undefined && topic.trim() !== '' && topic.length <= maxShortTextLength
      ? { topic }
      : {}),
    ...(subject !== undefined && (assistantSubjects as readonly string[]).includes(subject)
      ? { subject: subject as AssistantSubject }
      : {}),
    ...(grade !== undefined && (gradeLevels as readonly string[]).includes(grade)
      ? { grade: grade as GradeLevel }
      : {}),
  };
}
