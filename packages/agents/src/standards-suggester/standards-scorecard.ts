import type { QuestionSuggestion } from '@thp/domain';
import type { StandardsRequest } from '@thp/ports';

export const standardsMetrics = ['structure', 'matches', 'precision'] as const;
export type StandardsMetric = (typeof standardsMetrics)[number];
export type StandardsScores = Readonly<Record<StandardsMetric, number>>;

/** An eval case: an assignment, and the codes a teacher would accept for each question. */
export interface StandardsCase {
  readonly request: StandardsRequest;
  /** By question id; an empty list when no standard fits that question. */
  readonly expected: Readonly<Record<string, readonly string[]>>;
}

const share = (count: number, total: number) => (total === 0 ? 1 : count / total);

/**
 * Scores one eval case: questions that test a standard got one of its expected codes, and the
 * codes suggested were ones a teacher would accept (nothing forced onto a question that fits none).
 */
export function scoreStandardSuggestions(
  testCase: StandardsCase,
  suggestions: readonly QuestionSuggestion[] | null,
): StandardsScores {
  if (suggestions === null) return { structure: 0, matches: 0, precision: 0 };
  const expectedFor = (id: string) => testCase.expected[id] ?? [];
  const tested = testCase.request.questions.filter((q) => expectedFor(q.id).length > 0);
  const matched = tested.filter((question) => {
    const codes = suggestions.find((s) => s.questionId === question.id)?.codes ?? [];
    return codes.some((code) => expectedFor(question.id).includes(code));
  });
  const suggested = suggestions.flatMap((s) => s.codes.map((code) => ({ id: s.questionId, code })));
  const right = suggested.filter(({ id, code }) => expectedFor(id).includes(code));
  return {
    structure: 1,
    matches: share(matched.length, tested.length),
    precision: share(right.length, suggested.length),
  };
}
