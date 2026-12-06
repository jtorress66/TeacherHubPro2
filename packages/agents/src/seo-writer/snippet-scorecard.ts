import { checkSnippet, type SnippetCandidate } from '@thp/domain';
import type { SnippetDraft } from '@thp/ports';
import { languageEvidence } from '../drafting/language.ts';

export const snippetMetrics = ['structure', 'count', 'fits', 'language', 'grounded'] as const;
export type SnippetMetric = (typeof snippetMetrics)[number];
export type SnippetScores = Readonly<Record<SnippetMetric, number>>;

const numbersIn = (text: string) => text.match(/\d+(?:[.,]\d+)?/gu) ?? [];

/** One to ten in words, in each language, so "cuatro niveles" in a post allows "4 niveles". */
const numberWords: Readonly<Record<string, string>> = Object.fromEntries(
  [
    ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
    ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'],
    ['un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'],
    ['um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'],
    ['eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'],
    ['uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci'],
    ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'],
  ].flatMap((words) => words.map((word, index) => [word, String(index + 1)])),
);

/** The numbers a post states, in digits or as words. */
function statedNumbers(text: string): Set<string> {
  const words = text.toLowerCase().split(/[^\p{L}]+/u);
  const spelled = words.flatMap((word) => {
    const value = numberWords[word];
    return value === undefined ? [] : [value];
  });
  const han = (text.match(/\p{Script=Han}/gu) ?? []).flatMap((char) => {
    const value = numberWords[char];
    return value === undefined ? [] : [value];
  });
  return new Set([...numbersIn(text), ...spelled, ...han]);
}

/** The numbers a fix states that its post does not: invented statistics, prices or counts. */
export function snippetInventedNumbers(candidate: SnippetCandidate, draft: SnippetDraft): string[] {
  const stated = statedNumbers(`${candidate.title} ${candidate.description} ${candidate.excerpt}`);
  return numbersIn(`${draft.title} ${draft.description}`).filter((n) => !stated.has(n));
}

/**
 * Scores one eval case: a usable fix for every post, each within the search lengths, in the post's
 * language, and stating no number the post itself does not (no invented statistics or prices).
 */
export function scoreSnippets(
  candidates: readonly SnippetCandidate[],
  drafts: readonly SnippetDraft[] | null,
): SnippetScores {
  if (drafts === null) return { structure: 0, count: 0, fits: 0, language: 0, grounded: 0 };
  const share = (passing: (draft: SnippetDraft, candidate: SnippetCandidate) => boolean) => {
    const paired = drafts.flatMap((draft) => {
      const candidate = candidates.find(
        (c) => c.postId === draft.postId && c.locale === draft.locale,
      );
      return candidate === undefined ? [] : [{ draft, candidate }];
    });
    if (paired.length === 0) return 0;
    return (
      paired.filter(({ draft, candidate }) => passing(draft, candidate)).length / paired.length
    );
  };
  return {
    structure: 1,
    count: candidates.length === 0 ? 1 : Math.min(drafts.length / candidates.length, 1),
    fits: share((draft, candidate) => checkSnippet(draft, candidate.locale).ok),
    language: share((draft, candidate) => {
      const evidence = languageEvidence(`${draft.title} ${draft.description}`);
      return evidence.hits === 0 || evidence.language === candidate.locale;
    }),
    grounded: share((draft, candidate) => snippetInventedNumbers(candidate, draft).length === 0),
  };
}
