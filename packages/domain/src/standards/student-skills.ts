import { maxPoints } from '../gradebook/assignment.ts';
import type { Grade } from '../gradebook/grade.ts';
import type { Question } from '../gradebook/question.ts';
import type { AssignmentId, QuestionId } from '../shared/ids.ts';
import { compareDates, type LocalDate } from '../shared/local-date.ts';
import type { QuestionScore } from '../submissions/submission.ts';
import { describeStandard } from './standard-info.ts';
import type { StandardInfo } from './standards-list.ts';
import { onTrackPercent, watchPercent } from './standards-coverage.ts';

/** Most urgent first. */
export const skillLevels = ['reteach', 'practice', 'demonstrated', 'not_enough'] as const;
export type SkillLevel = (typeof skillLevels)[number];

/** The latest assignments covering at least this many questions decide a level. */
export const recentSkillQuestions = 10;
/** Fewer questions than this, all from one assignment, are not enough for a level. */
export const minSkillQuestions = 3;

/** The parts of an assignment the levels read. */
export interface SkillAssignment {
  readonly id: AssignmentId;
  readonly title: string;
  readonly points: number;
  readonly dueDate: LocalDate | null;
  readonly standards: readonly string[];
  readonly questions: readonly Pick<Question, 'id' | 'points' | 'standards'>[];
}

/** The student's grade: a teacher decision, never an AI draft. */
export type SkillGrade = Pick<Grade, 'assignmentId' | 'status' | 'score'>;

/** The student's submission, whose per-question scores count once the teacher confirmed it. */
export interface SkillSubmission {
  readonly assignmentId: AssignmentId;
  readonly status: string;
  readonly questionScores: Readonly<Record<QuestionId, Pick<QuestionScore, 'score'>>>;
}

/** What the student did in one of the class's games: practice, which never sets a level. */
export interface SkillPractice {
  readonly standards: readonly string[];
  /** Questions or items answered, in plays and live games. */
  readonly answered: number;
  readonly correct: number;
}

export interface StudentSkillsInput {
  readonly assignments: readonly SkillAssignment[];
  readonly grades: readonly SkillGrade[];
  readonly submissions: readonly SkillSubmission[];
  readonly practice: readonly SkillPractice[];
  /** What a code says for the school; the official lists alone without it. */
  readonly describe?: (code: string) => StandardInfo;
}

/** One standard for one student: the level and the evidence behind it. */
export interface StudentSkill {
  readonly standard: StandardInfo;
  readonly level: SkillLevel;
  /** Whole percent over the latest work that decided the level; null without enough. */
  readonly percent: number | null;
  /** All graded evidence: questions (an untagged assignment counts its questions, at least 1). */
  readonly questions: number;
  /** The graded assignments behind it, newest first. */
  readonly assignments: readonly { readonly id: AssignmentId; readonly title: string }[];
  readonly practice: {
    readonly games: number;
    readonly answered: number;
    /** Whole percent right; null when nothing was answered. */
    readonly percent: number | null;
  };
}

interface Evidence {
  readonly assignment: SkillAssignment;
  readonly earned: number;
  readonly possible: number;
  readonly questions: number;
}

const percentOf = (part: number, whole: number): number => Math.round((part / whole) * 100);

const scoredGrade = (grade: SkillGrade | undefined): number | null =>
  grade !== undefined && (grade.status === 'graded' || grade.status === 'late')
    ? grade.score
    : null;

/**
 * Per-question scores count only when the teacher confirmed the submission, every question has
 * a score, and they add up to the grade: a total the teacher changed by hand overrides them.
 */
function confirmedScores(
  assignment: SkillAssignment,
  score: number,
  submission: SkillSubmission | undefined,
): Readonly<Record<QuestionId, Pick<QuestionScore, 'score'>>> | null {
  if (submission?.status !== 'confirmed' || assignment.questions.length === 0) return null;
  const scores = assignment.questions.map((q) => submission.questionScores[q.id]?.score);
  if (scores.some((s) => s === undefined)) return null;
  const sum = scores.reduce<number>((total, s) => total + (s ?? 0), 0);
  return Math.abs(sum - score) < 1e-9 ? submission.questionScores : null;
}

/** What one graded assignment says about one standard, or null when it says nothing. */
function evidenceFor(
  code: string,
  assignment: SkillAssignment,
  score: number,
  submission: SkillSubmission | undefined,
): Evidence | null {
  const tagged = assignment.questions.filter((q) => q.standards.includes(code));
  const scores = confirmedScores(assignment, score, submission);
  if (scores !== null && tagged.length > 0) {
    return {
      assignment,
      earned: tagged.reduce((sum, q) => sum + (scores[q.id]?.score ?? 0), 0),
      possible: tagged.reduce((sum, q) => sum + q.points, 0),
      questions: tagged.length,
    };
  }
  const possible = maxPoints(assignment);
  if (!assignment.standards.includes(code) || possible <= 0) return null;
  return {
    assignment,
    earned: score,
    possible,
    questions: Math.max(1, assignment.questions.length),
  };
}

/** Newest due date first; undated work counts as the oldest. Ties keep the later one first. */
function newestFirst(assignments: readonly SkillAssignment[]): SkillAssignment[] {
  return assignments
    .map((assignment, index) => ({ assignment, index }))
    .sort((a, b) => {
      const [x, y] = [a.assignment.dueDate, b.assignment.dueDate];
      if (x !== y) {
        if (x === null) return 1;
        if (y === null) return -1;
        return compareDates(y, x);
      }
      return b.index - a.index;
    })
    .map((entry) => entry.assignment);
}

function levelOf(evidence: readonly Evidence[]): { level: SkillLevel; percent: number | null } {
  const questions = evidence.reduce((sum, e) => sum + e.questions, 0);
  if (evidence.length === 0 || (evidence.length < 2 && questions < minSkillQuestions)) {
    return { level: 'not_enough', percent: null };
  }
  const recent: Evidence[] = [];
  let counted = 0;
  for (const e of evidence) {
    if (counted >= recentSkillQuestions) break;
    recent.push(e);
    counted += e.questions;
  }
  const possible = recent.reduce((sum, e) => sum + e.possible, 0);
  const percent = percentOf(
    recent.reduce((sum, e) => sum + e.earned, 0),
    possible,
  );
  return { level: levelForPercent(percent), percent };
}

/** The level a whole percent shows, at the coverage report's cut-offs. */
export function levelForPercent(percent: number): Exclude<SkillLevel, 'not_enough'> {
  if (percent >= onTrackPercent) return 'demonstrated';
  return percent >= watchPercent ? 'practice' : 'reteach';
}

/**
 * One student's whole percent on a standard in one assignment, by the same rules as their level:
 * confirmed per-question scores on the standard's questions, otherwise the confirmed grade when
 * the assignment tests the standard. Null when there is no confirmed result.
 */
export function percentOnStandard(
  code: string,
  assignment: SkillAssignment,
  grade: SkillGrade | undefined,
  submission: SkillSubmission | undefined,
): number | null {
  const score = scoredGrade(grade);
  if (score === null) return null;
  const evidence = evidenceFor(code, assignment, score, submission);
  return evidence === null || evidence.possible <= 0
    ? null
    : percentOf(evidence.earned, evidence.possible);
}

function practiceFor(code: string, practice: readonly SkillPractice[]): StudentSkill['practice'] {
  const games = practice.filter((p) => p.standards.includes(code) && p.answered > 0);
  const answered = games.reduce((sum, p) => sum + p.answered, 0);
  const correct = games.reduce((sum, p) => sum + p.correct, 0);
  return {
    games: games.length,
    answered,
    percent: answered === 0 ? null : percentOf(correct, answered),
  };
}

/**
 * One student's level on every standard the class's graded work tests or its games practise.
 * Only teacher-confirmed grades set a level: the latest assignments covering at least
 * {@link recentSkillQuestions} questions decide it, at the coverage report's cut-offs.
 * Games are shown beside it as practice. Most urgent first.
 */
export function studentSkills(input: StudentSkillsInput): StudentSkill[] {
  const grades = new Map(input.grades.map((g) => [g.assignmentId, g]));
  const submissions = new Map(input.submissions.map((s) => [s.assignmentId, s]));
  const graded = newestFirst(input.assignments).flatMap((assignment) => {
    const score = scoredGrade(grades.get(assignment.id));
    return score === null ? [] : [{ assignment, score }];
  });
  const codes = [
    ...new Set([
      ...input.assignments.flatMap((a) => a.standards),
      ...input.practice.filter((p) => p.answered > 0).flatMap((p) => p.standards),
    ]),
  ];
  const skills = codes.map((code): StudentSkill => {
    const evidence = graded.flatMap(({ assignment, score }) => {
      const e = evidenceFor(code, assignment, score, submissions.get(assignment.id));
      return e === null ? [] : [e];
    });
    return {
      standard: (input.describe ?? describeStandard)(code),
      ...levelOf(evidence),
      questions: evidence.reduce((sum, e) => sum + e.questions, 0),
      assignments: evidence.map((e) => ({ id: e.assignment.id, title: e.assignment.title })),
      practice: practiceFor(code, input.practice),
    };
  });
  return skills
    .map((skill, index) => ({ skill, index }))
    .sort(
      (a, b) =>
        skillLevels.indexOf(a.skill.level) - skillLevels.indexOf(b.skill.level) ||
        a.index - b.index,
    )
    .map((entry) => entry.skill);
}

/** One point of a standard's growth line: the student's percent on one confirmed assignment. */
export interface GrowthPoint {
  readonly assignmentId: AssignmentId;
  readonly title: string;
  readonly dueDate: LocalDate | null;
  readonly percent: number;
}

/**
 * The student's percent on a standard in each assignment with a confirmed result, oldest first
 * (undated work counts as the oldest), by the same rules as their level.
 */
export function standardGrowth(code: string, input: StudentSkillsInput): GrowthPoint[] {
  const grades = new Map(input.grades.map((g) => [g.assignmentId, g]));
  const submissions = new Map(input.submissions.map((s) => [s.assignmentId, s]));
  return newestFirst(input.assignments)
    .reverse()
    .flatMap((assignment) => {
      const percent = percentOnStandard(
        code,
        assignment,
        grades.get(assignment.id),
        submissions.get(assignment.id),
      );
      return percent === null
        ? []
        : [
            {
              assignmentId: assignment.id,
              title: assignment.title,
              dueDate: assignment.dueDate,
              percent,
            },
          ];
    });
}
