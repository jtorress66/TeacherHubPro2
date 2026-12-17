import { describe, expect, it } from 'vitest';
import type { AssignmentId, QuestionId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import {
  studentSkills,
  type SkillAssignment,
  type SkillGrade,
  type SkillSubmission,
} from './student-skills.ts';

const nf = 'CCSS.Math.Content.4.NF.A.1';
const cmp = 'CCSS.Math.Content.4.NF.A.2';

/** An assignment due on the given day of December, with questions tagged as listed. */
function anAssignment(
  id: string,
  day: number | null,
  tags: readonly (readonly string[])[],
  standards?: readonly string[],
): SkillAssignment {
  const questions = tags.map((codes, i) => ({
    id: `${id}-q${String(i + 1)}` as QuestionId,
    points: 10,
    standards: codes,
  }));
  return {
    id: id as AssignmentId,
    title: `Quiz ${id}`,
    points: Math.max(10, questions.length * 10),
    dueDate: day === null ? null : (`2026-12-${String(day).padStart(2, '0')}` as LocalDate),
    standards: standards ?? [...new Set(tags.flat())],
    questions,
  };
}

const graded = (id: string, score: number): SkillGrade => ({
  assignmentId: id as AssignmentId,
  status: 'graded',
  score,
});

/** A confirmed submission with each question's score, in question order. */
const confirmed = (
  id: string,
  scores: readonly number[],
  status = 'confirmed',
): SkillSubmission => ({
  assignmentId: id as AssignmentId,
  status,
  questionScores: Object.fromEntries(
    scores.map((score, i) => [`${id}-q${String(i + 1)}`, { score }]),
  ),
});

const skillFor = (code: string, input: Parameters<typeof studentSkills>[0]) =>
  studentSkills(input).find((skill) => skill.standard.code === code);

const noPractice = { practice: [] };

describe('Student skill levels', () => {
  it('counts each tagged question’s points toward its own standard', () => {
    const quiz = anAssignment('a', 1, [[nf], [nf], [nf], [cmp]]);
    const input = {
      assignments: [quiz],
      grades: [graded('a', 30)],
      submissions: [confirmed('a', [10, 10, 10, 0])],
      ...noPractice,
    };
    expect(skillFor(nf, input)).toMatchObject({
      level: 'demonstrated',
      percent: 100,
      questions: 3,
    });
    // One question on one assignment is not enough to say.
    expect(skillFor(cmp, input)).toMatchObject({
      level: 'not_enough',
      percent: null,
      questions: 1,
    });
  });

  it('uses the cut-offs: 80% demonstrated, 70–79% needs practice, under 70% needs reteaching', () => {
    const level = (score: number) =>
      skillFor(nf, {
        assignments: [anAssignment('a', 1, [], [nf])],
        grades: [graded('a', score)],
        submissions: [],
        ...noPractice,
      });
    const twice = (score: number) =>
      skillFor(nf, {
        assignments: [anAssignment('a', 1, [], [nf]), anAssignment('b', 2, [], [nf])],
        grades: [graded('a', score), graded('b', score)],
        submissions: [],
        ...noPractice,
      });
    expect(level(8)?.level).toBe('not_enough');
    expect(twice(8)).toMatchObject({ level: 'demonstrated', percent: 80 });
    expect(twice(7.9)).toMatchObject({ level: 'practice', percent: 79 });
    expect(twice(7)).toMatchObject({ level: 'practice', percent: 70 });
    expect(twice(6.9)).toMatchObject({ level: 'reteach', percent: 69 });
  });

  it('counts the whole confirmed score when the questions are not tagged or there are none', () => {
    const paper = anAssignment('a', 1, [], [nf]);
    const untagged = anAssignment('b', 2, [[], [], []], [nf]);
    const skill = skillFor(nf, {
      assignments: [paper, untagged],
      grades: [graded('a', 5), graded('b', 30)],
      submissions: [confirmed('b', [10, 10, 10])],
      ...noPractice,
    });
    // 5/10 on paper and 30/30 on the untagged quiz: 35/40.
    expect(skill).toMatchObject({ level: 'demonstrated', percent: 88, questions: 4 });
  });

  it('scores an untagged quiz out of its questions’ points, not the 100 it was saved with', () => {
    // An online quiz keeps its default 100 points; its 3 questions are worth 3 + 2 + 5.
    const quiz: SkillAssignment = {
      ...anAssignment('a', 1, [[], [], []], [nf]),
      points: 100,
      questions: [3, 2, 5].map((points, i) => ({
        id: `a-q${String(i + 1)}` as QuestionId,
        points,
        standards: [],
      })),
    };
    const skill = skillFor(nf, {
      assignments: [quiz],
      grades: [graded('a', 10)],
      submissions: [confirmed('a', [3, 2, 5])],
      ...noPractice,
    });
    expect(skill).toMatchObject({ level: 'demonstrated', percent: 100, questions: 3 });
  });

  it('ignores per-question scores the teacher overrode with a different total', () => {
    const quiz = anAssignment('a', 1, [[nf], [nf], [cmp]]);
    const input = {
      assignments: [quiz],
      grades: [graded('a', 15)],
      submissions: [confirmed('a', [10, 10, 10])],
      ...noPractice,
    };
    // The whole 15/30 counts for each standard instead.
    expect(skillFor(nf, input)).toMatchObject({ level: 'reteach', percent: 50, questions: 3 });
    expect(skillFor(cmp, input)).toMatchObject({ level: 'reteach', percent: 50 });
  });

  it('never counts AI drafts: no grade, a pending grade or an unconfirmed submission', () => {
    const quiz = anAssignment('a', 1, [[nf], [nf], [nf]]);
    const without = skillFor(nf, {
      assignments: [quiz],
      grades: [{ assignmentId: 'a' as AssignmentId, status: 'pending', score: null }],
      submissions: [confirmed('a', [10, 10, 10], 'ai_graded')],
      ...noPractice,
    });
    expect(without).toMatchObject({ level: 'not_enough', questions: 0, assignments: [] });
    // A grade without a confirmed submission counts as a whole assignment.
    const whole = skillFor(nf, {
      assignments: [quiz],
      grades: [graded('a', 30)],
      submissions: [confirmed('a', [0, 0, 0], 'ai_graded')],
      ...noPractice,
    });
    expect(whole).toMatchObject({ level: 'demonstrated', percent: 100 });
  });

  it('leaves missing and excused work out', () => {
    const skill = skillFor(nf, {
      assignments: [anAssignment('a', 1, [], [nf]), anAssignment('b', 2, [], [nf])],
      grades: [
        { assignmentId: 'a' as AssignmentId, status: 'missing', score: 0 },
        { assignmentId: 'b' as AssignmentId, status: 'excused', score: null },
      ],
      submissions: [],
      ...noPractice,
    });
    expect(skill?.level).toBe('not_enough');
  });

  it('lets the latest ten questions decide, so improvement shows', () => {
    const tags = (n: number) => Array.from({ length: n }, () => [nf]);
    const september = anAssignment('old', 1, tags(10));
    const recent = anAssignment('new', 20, tags(10));
    const skill = skillFor(nf, {
      assignments: [september, recent],
      grades: [graded('old', 0), graded('new', 90)],
      submissions: [
        confirmed(
          'old',
          Array.from({ length: 10 }, () => 0),
        ),
        confirmed(
          'new',
          Array.from({ length: 10 }, (_, i) => (i === 0 ? 0 : 10)),
        ),
      ],
      ...noPractice,
    });
    expect(skill).toMatchObject({ level: 'demonstrated', percent: 90, questions: 20 });
    expect(skill?.assignments.map((a) => a.id)).toEqual(['new', 'old']);
  });

  it('counts undated work as the oldest', () => {
    const undated = anAssignment('u', null, [], [nf]);
    const tags = Array.from({ length: 10 }, () => [nf]);
    const dated = anAssignment('d', 3, tags);
    const skill = skillFor(nf, {
      assignments: [undated, dated],
      grades: [graded('u', 0), graded('d', 100)],
      submissions: [
        confirmed(
          'd',
          tags.map(() => 10),
        ),
      ],
      ...noPractice,
    });
    expect(skill).toMatchObject({ level: 'demonstrated', percent: 100 });
    expect(skill?.assignments.map((a) => a.id)).toEqual(['d', 'u']);
  });

  it('shows games as practice beside the level, never in it', () => {
    const skills = studentSkills({
      assignments: [anAssignment('a', 1, [], [nf]), anAssignment('b', 2, [], [nf])],
      grades: [graded('a', 5), graded('b', 5)],
      submissions: [],
      practice: [
        { standards: [nf], answered: 10, correct: 10 },
        { standards: [nf, cmp], answered: 10, correct: 6 },
        { standards: ['UNPLAYED'], answered: 0, correct: 0 },
      ],
    });
    expect(skills.find((s) => s.standard.code === nf)).toMatchObject({
      level: 'reteach',
      percent: 50,
      practice: { games: 2, answered: 20, percent: 80 },
    });
    // Practised only: listed, without a level.
    expect(skills.find((s) => s.standard.code === cmp)).toMatchObject({
      level: 'not_enough',
      practice: { games: 1, answered: 10, percent: 60 },
    });
    expect(skills.some((s) => s.standard.code === 'UNPLAYED')).toBe(false);
  });

  it('lists the most urgent first: reteach, practice, demonstrated, then not enough', () => {
    const skills = studentSkills({
      assignments: [
        anAssignment('1', 1, [], ['D', 'A']),
        anAssignment('2', 2, [], ['A']),
        anAssignment('3', 3, [], ['B']),
        anAssignment('4', 4, [], ['B']),
        anAssignment('5', 5, [], ['C']),
        anAssignment('6', 6, [], ['C']),
      ],
      grades: [
        graded('1', 10),
        graded('2', 10),
        graded('3', 7),
        graded('4', 7),
        graded('5', 2),
        graded('6', 2),
      ],
      submissions: [],
      ...noPractice,
    });
    expect(skills.map((s) => [s.standard.code, s.level])).toEqual([
      ['C', 'reteach'],
      ['B', 'practice'],
      ['A', 'demonstrated'],
      ['D', 'not_enough'],
    ]);
  });
});
