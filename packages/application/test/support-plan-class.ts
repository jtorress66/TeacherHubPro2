import { type QuestionId, type SupportPlanEdits } from '@thp/domain';
import { aSubmission } from '@thp/testing';
import { SaveQuestions, SetAssignmentStandards } from '../src/index.ts';
import { gradedClass, valueOf } from './classroom.ts';
import type { World } from './world.ts';

export const nf = 'CCSS.Math.Content.4.NF.A.2';
export const prompts = {
  q1: 'Which is greater: 3/8 or 3/5?',
  q2: 'Is 1/2 equal to 2/4?',
  q3: 'Is 5/12 more or less than 1/2?',
  q4: 'Order 2/3, 3/4 and 5/8.',
};
export const timeZone = 'America/Puerto_Rico';

/**
 * A four-question quiz on one standard, confirmed per question: Ana 16 of 40 and Ben 22 of 40,
 * so both need targeted support; Cara has no grade. Ana's and Ben's names never reach the AI.
 */
export async function groupedClass(world: World, email?: string) {
  const s = await gradedClass(world, email);
  const quiz = await s.assign('Fractions quiz', 'Pruebas cortas', 40, '2026-08-25');
  const base = { actor: s.actor, classId: s.cls.id, assignmentId: quiz.id };
  valueOf(await new SetAssignmentStandards(world).execute({ ...base, standards: [nf] }));
  valueOf(
    await new SaveQuestions(world).execute({
      ...base,
      questions: Object.entries(prompts).map(([id, prompt]) => ({
        id: id as QuestionId,
        type: 'short_answer' as const,
        prompt,
        modelAnswer: '3/5',
        points: 10,
        standards: [nf],
      })),
    }),
  );
  const confirmed = async (student: { id: (typeof s.ana)['id'] }, scores: number[]) => {
    const total = scores.reduce((sum, score) => sum + score, 0);
    await world.submissions.save({
      ...aSubmission({
        id: `sub-${student.id}` as ReturnType<typeof aSubmission>['id'],
        schoolId: s.actor.schoolId,
        assignmentId: quiz.id,
        studentId: student.id,
        maxPoints: 40,
        questionScores: Object.fromEntries(
          scores.map((score, i) => [
            `q${String(i + 1)}`,
            { score, feedback: null, source: 'auto' as const },
          ]),
        ),
      }),
      status: 'confirmed',
      finalScore: total,
      confirmedBy: s.actor.id,
    });
    return { studentId: student.id, status: 'graded' as const, score: total };
  };
  await s.grade(quiz.id, [
    await confirmed(s.ana, [0, 10, 2, 4]),
    await confirmed(s.ben, [2, 10, 6, 4]),
  ]);
  const group = { actor: s.actor, classId: s.cls.id, standard: nf, level: 'reteach' as const };
  return { ...s, quiz, group };
}

export const edits = (overrides: Partial<SupportPlanEdits> = {}): SupportPlanEdits => ({
  goal: 'Compare fractions with benchmarks',
  strategy: 'Fraction strips first.',
  activities: [{ text: 'Strips', minutes: 10 }],
  materials: ['worksheet', 'quiz'],
  check: 'A 5-question quiz',
  reviewDate: '2026-09-15',
  ...overrides,
});
