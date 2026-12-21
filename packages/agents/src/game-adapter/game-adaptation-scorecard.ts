import { namesACondition, type AdaptedGameText } from '@thp/domain';
import type { GameAdaptationRequest } from '@thp/ports';

export const gameAdaptationMetrics = [
  'structure',
  'keepsChoices',
  'noCondition',
  'supportBuiltIn',
] as const;
export type GameAdaptationMetric = (typeof gameAdaptationMetrics)[number];
export type GameAdaptationScores = Readonly<Record<GameAdaptationMetric, number>>;

/** An eval case: a game, and signs the requested help is in the version. */
export interface GameAdaptationCase {
  readonly request: GameAdaptationRequest;
  /** Each pattern is help a teacher would expect for the chosen areas (bold key words…). */
  readonly expects: readonly RegExp[];
}

const share = (count: number, total: number) => (total === 0 ? 1 : count / total);

/**
 * Scores one eval case: the version was usable; every choice still says what the original said
 * (so the right answer stays right); no condition is named; and the requested help is there.
 */
export function scoreGameAdaptation(
  testCase: GameAdaptationCase,
  text: AdaptedGameText | null,
): GameAdaptationScores {
  if (text === null) return { structure: 0, keepsChoices: 0, noCondition: 0, supportBuiltIn: 0 };
  const choices = testCase.request.text.items.flatMap((original, i) =>
    original.options.map((option, j) => ({
      original: option.toLowerCase(),
      adapted: (text.items[i]?.options[j] ?? '').toLowerCase(),
    })),
  );
  const kept = choices.filter((c) => c.adapted.includes(c.original));
  const words = text.items.flatMap((item) => [item.text, ...item.options]).join('\n');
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
