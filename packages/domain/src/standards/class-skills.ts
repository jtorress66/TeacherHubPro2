import type { AssignmentId, StudentId } from '../shared/ids.ts';
import { describeStandard } from './standard-info.ts';
import type { StandardInfo } from './standards-list.ts';
import {
  skillLevels,
  studentSkills,
  type SkillAssignment,
  type SkillGrade,
  type SkillLevel,
  type SkillPractice,
  type SkillSubmission,
} from './student-skills.ts';

/** A class's work, each piece tied to a roster student by ID. */
export interface ClassSkillsInput {
  /** What a code says for the school; the official lists alone without it. */
  readonly describe?: (code: string) => StandardInfo;
  readonly assignments: readonly SkillAssignment[];
  /** The current roster, with the names the teacher sees; nobody else's work counts. */
  readonly students: readonly { readonly id: StudentId; readonly name: string }[];
  readonly grades: readonly (SkillGrade & { readonly studentId: StudentId })[];
  readonly submissions: readonly (SkillSubmission & { readonly studentId: StudentId })[];
  readonly practice: readonly (SkillPractice & { readonly studentId: StudentId })[];
}

/** One student in a skill group, with the evidence behind their level. */
export interface SkillGroupMember {
  readonly studentId: StudentId;
  readonly name: string;
  readonly percent: number | null;
  readonly questions: number;
}

/** One standard across a class: how many students are at each level, and who. */
export interface ClassSkill {
  readonly standard: StandardInfo;
  readonly counts: Readonly<Record<SkillLevel, number>>;
  /** Targeted support (reteach), reinforcement (practice), enrichment (demonstrated), not enough. */
  readonly groups: Readonly<Record<SkillLevel, readonly SkillGroupMember[]>>;
  /** Confirmed graded questions behind the levels, over every student. */
  readonly questions: number;
  /** The graded assignments behind the levels. */
  readonly assignments: number;
}

const emptyGroups = (): Record<SkillLevel, SkillGroupMember[]> => ({
  reteach: [],
  practice: [],
  demonstrated: [],
  not_enough: [],
});

/** Lowest first, so the students who need help most lead; names break ties. */
const byNeed = (a: SkillGroupMember, b: SkillGroupMember): number =>
  (a.percent ?? 0) - (b.percent ?? 0) || a.name.localeCompare(b.name);

/**
 * Every standard a class tests or practises, with its students grouped by their own level
 * (the student page's rules, so the two never disagree). Most students needing reteaching
 * first, then needing practice; ties keep the standards' order.
 */
export function classSkills(input: ClassSkillsInput): ClassSkill[] {
  const codes: string[] = [];
  const groups = new Map<string, Record<SkillLevel, SkillGroupMember[]>>();
  const evidence = new Map<string, { questions: number; assignments: Set<AssignmentId> }>();
  for (const student of input.students) {
    const mine = <T extends { readonly studentId: StudentId }>(rows: readonly T[]) =>
      rows.filter((row) => row.studentId === student.id);
    const skills = studentSkills({
      assignments: input.assignments,
      grades: mine(input.grades),
      submissions: mine(input.submissions),
      practice: mine(input.practice),
      ...(input.describe === undefined ? {} : { describe: input.describe }),
    });
    for (const skill of skills) {
      const code = skill.standard.code;
      if (!groups.has(code)) {
        codes.push(code);
        groups.set(code, emptyGroups());
        evidence.set(code, { questions: 0, assignments: new Set() });
      }
      groups.get(code)?.[skill.level].push({
        studentId: student.id,
        name: student.name,
        percent: skill.percent,
        questions: skill.questions,
      });
      const total = evidence.get(code);
      if (total !== undefined) {
        total.questions += skill.questions;
        for (const a of skill.assignments) total.assignments.add(a.id);
      }
    }
  }
  const rows = codes.map((code, index) => {
    const byLevel = groups.get(code) ?? emptyGroups();
    for (const level of skillLevels) byLevel[level].sort(byNeed);
    const counts = Object.fromEntries(
      skillLevels.map((level) => [level, byLevel[level].length]),
    ) as Record<SkillLevel, number>;
    const total = evidence.get(code);
    return {
      index,
      skill: {
        standard: (input.describe ?? describeStandard)(code),
        counts,
        groups: byLevel,
        questions: total?.questions ?? 0,
        assignments: total?.assignments.size ?? 0,
      },
    };
  });
  return rows
    .sort(
      (a, b) =>
        b.skill.counts.reteach - a.skill.counts.reteach ||
        b.skill.counts.practice - a.skill.counts.practice ||
        a.index - b.index,
    )
    .map((row) => row.skill);
}

/** The standards worth a teacher's attention first: those with at least one student levelled. */
export function skillsNeedingAttention(skills: readonly ClassSkill[], limit: number): ClassSkill[] {
  return skills
    .filter((skill) => skill.counts.reteach + skill.counts.practice + skill.counts.demonstrated > 0)
    .slice(0, limit);
}
