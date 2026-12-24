import { parseMaterialSupports, type MaterialSupportArea } from '../students/material-supports.ts';
import type { ClassId } from '../shared/ids.ts';
import { isLanguage, type Language } from '../shared/language.ts';
import { parseLocalDate, type LocalDate } from '../shared/local-date.ts';
import { plainText } from '../shared/plain-text.ts';
import { ok, type Result } from '../shared/result.ts';
import {
  invalid,
  isWholeNumberIn,
  optionalText,
  outOfRange,
  requiredText,
  type ValidationError,
} from '../shared/validation.ts';
import { isGradeLevel, type GradeLevel } from '../standards/common-core.ts';
import { chosenCourse } from '../standards/chosen-course.ts';
import { placeCodes, type StandardsBook } from '../standards/standards-list.ts';
import {
  defaultStandardsList,
  isStandardsListId,
  type StandardsListId,
} from '../standards/standards-list-ids.ts';
import {
  draftDifficulties,
  isPlanSubject,
  maxDraftMinutes,
  maxInstructionsLength,
  minDraftMinutes,
  type DraftDifficulty,
  type PlanSubject,
} from './draft-options.ts';
import type { LessonPlanKind, PlanBodyInput } from './lesson-plan.ts';
import { isMonday } from './plan-fields.ts';
import type { PlanDayInput } from './weekly-plan.ts';

/** What a teacher asks the AI to draft. It holds no student data. */
export interface DraftRequest {
  readonly kind: LessonPlanKind;
  /** Needed for weekly plans (it picks the standards); Conversational English has none. */
  readonly subject: PlanSubject | null;
  readonly grade: GradeLevel;
  readonly topic: string;
  readonly difficulty: DraftDifficulty;
  readonly durationMinutes: number;
  readonly language: Language;
  readonly instructions: string | null;
  /** The week's Monday for a weekly plan; the lesson date for Conversational English. */
  readonly start: LocalDate;
  readonly classId: ClassId | null;
  /** Follow the school's curriculum guide for this subject and grade, when it has one. */
  readonly followCurriculum: boolean;
  /** Learning-support areas the material is also written for (needs, never conditions). */
  readonly supports: readonly MaterialSupportArea[];
  /** The official list whose codes the AI may cite. */
  readonly standardsList: StandardsListId;
  /** The high school course, where the list goes by course. */
  readonly standardsCourse?: string;
}

export interface DraftRequestInput {
  readonly kind: string;
  readonly subject?: string | null;
  readonly grade: string;
  readonly topic: string;
  readonly difficulty?: string;
  readonly durationMinutes?: number;
  readonly language: string;
  readonly instructions?: string | null;
  readonly start: string;
  readonly classId?: ClassId | null;
  readonly followCurriculum?: boolean;
  readonly supports?: readonly string[];
  readonly standardsList?: string;
  readonly standardsCourse?: string;
}

const kindNeeds: Readonly<Record<LessonPlanKind, { subject: boolean; monday: boolean }>> = {
  weekly: { subject: true, monday: true },
  conversational_english: { subject: false, monday: false },
};

const isKind = (value: string): value is LessonPlanKind => Object.hasOwn(kindNeeds, value);

export function createDraftRequest(
  input: DraftRequestInput,
): Result<DraftRequest, ValidationError> {
  if (!isKind(input.kind)) return invalid('kind', 'not_allowed');
  const needs = kindNeeds[input.kind];
  const subject = input.subject ?? null;
  if (subject !== null && !isPlanSubject(subject)) return invalid('subject', 'not_allowed');
  if (needs.subject && subject === null) return invalid('subject', 'required');
  if (!isGradeLevel(input.grade)) return invalid('grade', 'not_allowed');
  const topic = requiredText('topic', input.topic);
  if (!topic.ok) return topic;
  const difficulty = input.difficulty ?? 'medium';
  if (!(draftDifficulties as readonly string[]).includes(difficulty)) {
    return invalid('difficulty', 'not_allowed');
  }
  const minutes = input.durationMinutes ?? 45;
  const allowed = { min: minDraftMinutes, max: maxDraftMinutes };
  if (!isWholeNumberIn(minutes, allowed)) return outOfRange('durationMinutes', allowed);
  if (!isLanguage(input.language)) return invalid('language', 'not_allowed');
  const instructions = optionalText('instructions', input.instructions, maxInstructionsLength);
  if (!instructions.ok) return instructions;
  const start = parseLocalDate('start', input.start);
  if (!start.ok) return start;
  if (needs.monday && !isMonday(start.value)) return invalid('start', 'not_allowed');
  const supports = parseMaterialSupports('supports', input.supports);
  if (!supports.ok) return supports;
  const standardsList = input.standardsList ?? defaultStandardsList;
  if (!isStandardsListId(standardsList)) return invalid('standardsList', 'not_allowed');
  const course = chosenCourse({
    standardsList,
    subject: needs.subject ? subject : null,
    grade: input.grade,
    course: input.standardsCourse,
  });
  if (!course.ok) return course;

  return ok({
    kind: input.kind,
    subject: needs.subject ? subject : null,
    grade: input.grade,
    topic: topic.value,
    difficulty: difficulty as DraftDifficulty,
    durationMinutes: minutes,
    language: input.language,
    instructions: instructions.value,
    start: start.value,
    classId: input.classId ?? null,
    followCurriculum: input.followCurriculum === true,
    supports: supports.value,
    standardsList,
    ...(course.value === null ? {} : { standardsCourse: course.value }),
  });
}

/** The parts of a weekly plan the AI may fill in. */
export interface WeeklyDraft {
  readonly kind: 'weekly';
  readonly unit: string | null;
  readonly objective: string;
  readonly skills: readonly string[];
  readonly standards: readonly string[];
  readonly expectations: string | null;
  readonly days: readonly PlanDayInput[];
}

/** The parts of a Conversational English plan the AI may fill in. */
export interface ConversationalDraft {
  readonly kind: 'conversational_english';
  readonly title: string;
  readonly topic: string | null;
  readonly learningObjectives: string | null;
  readonly materials: string | null;
  readonly hook: string | null;
  readonly learningGoal: string | null;
  readonly closure: string | null;
  readonly notes: string | null;
}

export type LessonPlanDraft = WeeklyDraft | ConversationalDraft;

export interface DraftedPlan {
  readonly title: string | null;
  readonly body: PlanBodyInput;
}

/** What is known when AI drafts a weekly plan, so its title, grade and teacher are filled in. */
export interface AskedPlan {
  readonly topic?: string;
  readonly grade?: GradeLevel;
  readonly teacherName?: string;
  /** The school's standards, to put its own codes in their categories. */
  readonly book?: StandardsBook;
}

const plain = (text: string | null | undefined): string | null =>
  text === null || text === undefined ? null : plainText(text);

/** The AI's words without formatting marks: the plan's boxes and printout show plain text. */
const plainDay = (day: PlanDayInput): PlanDayInput => ({
  ...day,
  theme: plain(day.theme),
  notes: plain(day.notes),
  activities: (day.activities ?? []).map(({ type, notes }) => ({ type, notes: plain(notes) })),
});

const fromDraft: {
  readonly [K in LessonPlanKind]: (
    draft: Extract<LessonPlanDraft, { kind: K }>,
    start: LocalDate,
    asked: AskedPlan,
  ) => DraftedPlan;
} = {
  weekly: (draft, start, asked) => ({
    title: asked.topic ?? null,
    body: {
      kind: 'weekly',
      unit: plain(draft.unit),
      teacherName: asked.teacherName ?? null,
      grade: asked.grade ?? null,
      weeks: [
        {
          weekStart: start,
          objective: plainText(draft.objective),
          skills: draft.skills.map(plainText),
          ...placeCodes(draft.standards, asked.book),
          expectations: plain(draft.expectations),
          days: draft.days.map(plainDay),
        },
      ],
    },
  }),
  conversational_english: (draft, start) => ({
    title: plainText(draft.title),
    body: {
      kind: draft.kind,
      lessonDate: start,
      topic: plain(draft.topic),
      learningObjectives: plain(draft.learningObjectives),
      materials: plain(draft.materials),
      hook: plain(draft.hook),
      learningGoal: plain(draft.learningGoal),
      closure: plain(draft.closure),
      notes: plain(draft.notes),
    },
  }),
};

type FromDraft = (draft: LessonPlanDraft, start: LocalDate, asked: AskedPlan) => DraftedPlan;

/** A new plan's content from an AI draft; the teacher edits and saves it. */
export const draftedPlan = (
  draft: LessonPlanDraft,
  start: LocalDate,
  asked: AskedPlan = {},
): DraftedPlan => (fromDraft[draft.kind] as FromDraft)(draft, start, asked);
