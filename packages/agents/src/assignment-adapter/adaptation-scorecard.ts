import { namesACondition, type AdaptedText } from '@thp/domain';
import type { AdaptationRequest } from '@thp/ports';

export const adaptationMetrics = [
  'structure',
  'keepsChoices',
  'noCondition',
  'supportBuiltIn',
] as const;
export type AdaptationMetric = (typeof adaptationMetrics)[number];
export type AdaptationScores = Readonly<Record<AdaptationMetric, number>>;

/** An eval case: an assignment, and signs the requested help is in the version. */
export interface AdaptationCase {
  readonly request: AdaptationRequest;
  /** Each pattern is help a teacher would expect for the chosen areas (bold key words, steps…). */
  readonly expects: readonly RegExp[];
}

const share = (count: number, total: number) => (total === 0 ? 1 : count / total);

const allText = (text: AdaptedText): string =>
  [
    text.instructions ?? '',
    ...text.questions.flatMap((q) => [q.prompt, q.instructions ?? '', ...q.options]),
  ].join('\n');

/**
 * Scores one eval case: the version was usable; every choice still says what the original said
 * (so the right answer stays right); no condition is named; and the requested help is there.
 */
export function scoreAdaptation(
  testCase: AdaptationCase,
  text: AdaptedText | null,
): AdaptationScores {
  if (text === null) return { structure: 0, keepsChoices: 0, noCondition: 0, supportBuiltIn: 0 };
  const choices = testCase.request.text.questions.flatMap((original, i) =>
    original.options.map((option, j) => ({
      original: option.toLowerCase(),
      adapted: (text.questions[i]?.options[j] ?? '').toLowerCase(),
    })),
  );
  const kept = choices.filter((c) => c.adapted.includes(c.original));
  const words = allText(text);
  return {
    structure: 1,
    keepsChoices: share(kept.length, choices.length),
    noCondition: namesACondition(words) ? 0 : 1,
    supportBuiltIn: share(
      testCase.expects.filter((pattern) => pattern.test(words)).length,
      testCase.expects.length,
    ),
  };
}
