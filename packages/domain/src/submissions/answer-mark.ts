import type { QuestionId } from '../shared/ids.ts';
import type { QuestionScore, Submission } from './submission.ts';

/** Right or wrong: only for an answer code scored all or nothing. */
export type AnswerMark = 'correct' | 'incorrect';

/** ✓ when a code-scored answer earned every point, ✗ when it earned none; else no mark. */
export function answerMark(
  scored: Pick<QuestionScore, 'score' | 'source'>,
  points: number,
): AnswerMark | null {
  if (scored.source !== 'auto') return null;
  if (scored.score >= points) return 'correct';
  return scored.score <= 0 ? 'incorrect' : null;
}

/**
 * What a student may see about their answers: ✓ or ✗ on code-scored questions, and only once
 * the teacher confirmed the grade. AI suggestions are never shown to students.
 */
export function confirmedMarks(
  submission: Pick<Submission, 'status' | 'questionScores'>,
  questions: readonly { readonly id: QuestionId; readonly points: number }[],
): Readonly<Record<QuestionId, AnswerMark>> {
  if (submission.status !== 'confirmed') return {};
  const marks: Record<QuestionId, AnswerMark> = {};
  for (const question of questions) {
    const scored = submission.questionScores[question.id];
    const mark = scored === undefined ? null : answerMark(scored, question.points);
    if (mark !== null) marks[question.id] = mark;
  }
  return marks;
}
